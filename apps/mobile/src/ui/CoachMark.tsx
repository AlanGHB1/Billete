import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '../theme';
import { Button } from './Button';
import { cx } from './cx';
import { IconButton } from './IconButton';
import { ArrowLeft } from './icons';
import { Text } from './Text';

/**
 * CoachMark (CLAUDE.md §5): la burbuja de los recorridos guiados, encima de las pantallas reales.
 *
 * Cómo encaja:
 * - Cada pantalla marca lo que se puede señalar con `<CoachMarkTarget id="…">`.
 * - `Screen` (y las listas que no lo usan) pone un `CoachMarkScope` y una `CoachMarkLayer`: la capa
 *   oscurece su pantalla, deja un hueco sobre el elemento del paso y pone la burbuja al lado.
 *   Va dentro de cada pantalla, y no en la raíz, para quedar también encima de las hojas modales.
 * - La funcionalidad `recorridos` decide qué paso toca y le pasa el paso a `CoachMarkProvider`.
 * - Si el elemento no aparece (otro estado de la pantalla, datos que no hay), la burbuja sale igual,
 *   abajo y sin hueco, para que el recorrido nunca se quede colgado.
 *
 * Mientras hay un paso, el velo no deja tocar la pantalla: solo los botones de la burbuja.
 */

/** Parámetros que da la pantalla para el texto del paso: «Cuando tengas $10 o más». */
export type CoachMarkParams = Record<string, string>;

export interface CoachMarkContent {
  /** Nombre del recorrido: «Así funciona Billete». */
  tourName: string;
  title: string;
  body: string;
  /** Paso actual, desde 1. */
  current: number;
  total: number;
  /** «Siguiente», o «Empezar» / «Entendido» en el último. */
  nextLabel: string;
}

export interface CoachMarkStep {
  /** Cambia en cada paso: sirve para volver a medir y para el lector de pantalla. */
  key: string;
  /** El `id` del `CoachMarkTarget` que se señala. */
  targetId: string;
  content: (params: CoachMarkParams) => CoachMarkContent;
  onNext: () => void;
  /** Sin él (primer paso) no sale «Paso anterior». */
  onBack?: () => void;
  onSkip: () => void;
}

type ViewInstance = ComponentRef<typeof View>;

interface TargetEntry {
  scope: string;
  view: ViewInstance | null;
  params: CoachMarkParams;
}

interface CoachMarkContextValue {
  step: CoachMarkStep | null;
  targets: ReadonlyMap<string, TargetEntry>;
  register: (id: string, entry: TargetEntry) => void;
  unregister: (id: string, view: ViewInstance | null) => void;
}

const CoachMarkContext = createContext<CoachMarkContextValue>({
  step: null,
  targets: new Map(),
  register: () => undefined,
  unregister: () => undefined,
});

const ScopeContext = createContext<string>('root');

/** Hay un recorrido en marcha (la barra de pestañas se oscurece y no se puede tocar). */
export function useCoachMarkActive() {
  return useContext(CoachMarkContext).step !== null;
}

/** Tiempo de espera antes de enseñar la burbuja sin hueco si el elemento no aparece. */
const MISSING_TARGET_MS = 1500;

export function CoachMarkProvider({
  step,
  children,
}: {
  step: CoachMarkStep | null;
  children: ReactNode;
}) {
  const [targets, setTargets] = useState<ReadonlyMap<string, TargetEntry>>(() => new Map());
  const register = useCallback((id: string, entry: TargetEntry) => {
    setTargets((prev) => {
      const old = prev.get(id);
      if (
        old &&
        old.scope === entry.scope &&
        old.view === entry.view &&
        sameParams(old.params, entry.params)
      ) {
        return prev;
      }
      const next = new Map(prev);
      next.set(id, entry);
      return next;
    });
  }, []);
  const unregister = useCallback((id: string, view: ViewInstance | null) => {
    setTargets((prev) => {
      if (prev.get(id)?.view !== view) return prev;
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  }, []);
  const value = useMemo(
    () => ({ step, targets, register, unregister }),
    [step, targets, register, unregister],
  );

  return (
    <CoachMarkContext.Provider value={value}>
      {children}
      <MissingTargetLayer />
    </CoachMarkContext.Provider>
  );
}

function sameParams(a: CoachMarkParams, b: CoachMarkParams) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

/** Marca un elemento que un paso puede señalar. `params` completa el texto del paso. */
export function CoachMarkTarget({
  id,
  params,
  children,
  className,
}: {
  id: string;
  params?: CoachMarkParams;
  children: ReactNode;
  className?: string;
}) {
  const { register, unregister } = useContext(CoachMarkContext);
  const scope = useContext(ScopeContext);
  const [view, setView] = useState<ViewInstance | null>(null);
  // Mismo objeto mientras no cambien los valores: así no se registra en cada render.
  const paramsKey = JSON.stringify(params ?? {});
  useEffect(() => {
    if (!view) return undefined;
    register(id, { scope, view, params: JSON.parse(paramsKey) as CoachMarkParams });
    return () => unregister(id, view);
  }, [id, scope, view, paramsKey, register, unregister]);

  return (
    <View ref={setView} collapsable={false} className={className}>
      {children}
    </View>
  );
}

/** Agrupa los elementos de una pantalla para que su capa sepa cuáles son suyos. */
export function CoachMarkScope({ children }: { children: ReactNode }) {
  const scope = useId();
  return <ScopeContext.Provider value={scope}>{children}</ScopeContext.Provider>;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function measure(view: ViewInstance): Promise<Box | null> {
  return new Promise((resolve) => {
    try {
      view.measureInWindow((x, y, width, height) =>
        resolve(Number.isFinite(x) && Number.isFinite(y) ? { x, y, width, height } : null),
      );
    } catch {
      resolve(null);
    }
  });
}

const HOLE_PADDING = 6;
const ARROW = 14;
const SIDE = 16;
/** Alto de la burbuja antes de medirla (para decidir si cabe abajo). */
const BUBBLE_GUESS = 230;

/**
 * Capa de una pantalla: oscurece, deja el hueco y coloca la burbuja. Si el elemento queda fuera de
 * la vista, desplaza la pantalla con `scrollBy` para que se vean juntos el elemento y la burbuja.
 */
export function CoachMarkLayer({ scrollBy }: { scrollBy?: (dy: number) => void }) {
  const { step, targets } = useContext(CoachMarkContext);
  const scope = useContext(ScopeContext);
  const entry = step ? targets.get(step.targetId) : undefined;
  if (!step || !entry || entry.scope !== scope) return null;
  return <TargetOverlay key={step.key} step={step} entry={entry} scrollBy={scrollBy} />;
}

function TargetOverlay({
  step,
  entry,
  scrollBy,
}: {
  step: CoachMarkStep;
  entry: TargetEntry;
  scrollBy?: (dy: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const layerRef = useRef<ViewInstance>(null);
  const [layer, setLayer] = useState<Box | null>(null);
  const [hole, setHole] = useState<Box | null>(null);
  const [bubbleHeight, setBubbleHeight] = useState(0);
  const scrolls = useRef(0);
  const bubbleRef = useRef(0);
  useEffect(() => {
    bubbleRef.current = bubbleHeight;
  }, [bubbleHeight]);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = async () => {
      const [own, target] = await Promise.all([
        layerRef.current ? measure(layerRef.current) : null,
        entry.view ? measure(entry.view) : null,
      ]);
      if (!alive || !own || !target) return;
      const box = { ...target, x: target.x - own.x, y: target.y - own.y };
      setLayer((prev) => (sameBox(prev, own) ? prev : own));
      setHole((prev) => (sameBox(prev, box) ? prev : box));

      // ¿Se ven el elemento y la burbuja? Si no, se desplaza (dos intentos como mucho).
      const bubble = bubbleRef.current || BUBBLE_GUESS;
      const top = insets.top + 8;
      const bottom = own.height - Math.max(insets.bottom, 16);
      const fitsBelow = box.y + box.height + ARROW + bubble <= bottom;
      const fitsAbove = box.y - ARROW - bubble >= top;
      const visible = box.y >= top && box.y + box.height <= bottom;
      if (scrollBy && scrolls.current < 2 && (!visible || (!fitsBelow && !fitsAbove))) {
        scrolls.current += 1;
        const wanted = Math.max(top + 8, (own.height - (box.height + ARROW + bubble)) / 2);
        scrollBy(box.y - wanted);
      }
    };
    // Se mide al empezar y luego a menudo: los datos que llegan mueven las cosas de sitio.
    const loop = () => {
      void update();
      timer = setTimeout(loop, 400);
    };
    loop();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [entry.view, insets.top, insets.bottom, scrollBy, window.width, window.height]);

  const height = layer?.height ?? window.height;
  const width = layer?.width ?? window.width;
  const padded = hole
    ? {
        x: hole.x - HOLE_PADDING,
        y: hole.y - HOLE_PADDING,
        width: hole.width + HOLE_PADDING * 2,
        height: hole.height + HOLE_PADDING * 2,
      }
    : null;

  let placement: Placement = { kind: 'bottom' };
  if (padded) {
    const bubble = bubbleHeight || BUBBLE_GUESS;
    const top = insets.top + 8;
    const bottom = height - Math.max(insets.bottom, 16);
    const below = padded.y + padded.height + ARROW;
    const arrowX = Math.min(Math.max(padded.x + padded.width / 2, SIDE + 28), width - SIDE - 28);
    if (below + bubble <= bottom) placement = { kind: 'below', top: below, arrowX };
    else if (padded.y - ARROW - bubble >= top) {
      placement = { kind: 'above', bottom: height - padded.y + ARROW, arrowX };
    }
  }

  return (
    <View
      ref={layerRef}
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      accessibilityViewIsModal
    >
      <Scrim width={width} height={height} hole={padded} />
      <PlacedBubble
        step={step}
        params={entry.params}
        placement={placement}
        bottomInset={insets.bottom}
        onHeight={setBubbleHeight}
        ready={hole !== null}
      />
    </View>
  );
}

function sameBox(a: Box | null, b: Box) {
  return (
    a !== null &&
    Math.abs(a.x - b.x) < 1 &&
    Math.abs(a.y - b.y) < 1 &&
    Math.abs(a.width - b.width) < 1 &&
    Math.abs(a.height - b.height) < 1
  );
}

type Placement =
  | { kind: 'below'; top: number; arrowX: number }
  | { kind: 'above'; bottom: number; arrowX: number }
  | { kind: 'bottom' };

/** El velo, con un hueco redondeado y un aro claro alrededor del elemento. */
function Scrim({ width, height, hole }: { width: number; height: number; hole: Box | null }) {
  const { palette, scheme } = useTheme();
  if (!hole) {
    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }]}
      />
    );
  }
  const r = Math.min(hole.height / 2, 28);
  const { x, y, width: w, height: h } = hole;
  const outer = `M0 0H${width}V${height}H0Z`;
  const inner =
    `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={outer + inner} fill={palette.scrim} fillRule="evenodd" />
      <Rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill="none"
        stroke={scheme === 'light' ? palette.surface : palette.link}
        strokeOpacity={0.9}
        strokeWidth={4}
      />
    </Svg>
  );
}

function PlacedBubble({
  step,
  params,
  placement,
  bottomInset,
  onHeight,
  ready,
}: {
  step: CoachMarkStep;
  params: CoachMarkParams;
  placement: Placement;
  bottomInset: number;
  onHeight: (height: number) => void;
  ready: boolean;
}) {
  const position =
    placement.kind === 'below'
      ? { top: placement.top }
      : placement.kind === 'above'
        ? { bottom: placement.bottom }
        : { bottom: Math.max(bottomInset, 16) + 8 };
  const arrowX = placement.kind === 'bottom' ? null : placement.arrowX;

  return (
    <View
      style={[{ position: 'absolute', left: SIDE, right: SIDE, opacity: ready ? 1 : 0 }, position]}
      onLayout={(e: LayoutChangeEvent) => onHeight(Math.round(e.nativeEvent.layout.height))}
    >
      {arrowX !== null ? (
        <View
          pointerEvents="none"
          className="absolute h-4 w-4 rotate-45 bg-surface"
          style={[
            { left: arrowX - SIDE - 8 },
            placement.kind === 'below' ? { top: -6 } : { bottom: -6 },
          ]}
        />
      ) : null}
      <CoachMarkBubble {...step.content(params)} step={step} />
    </View>
  );
}

/** La burbuja en sí (también la usa el catálogo). */
export function CoachMarkBubble({
  tourName,
  title,
  body,
  current,
  total,
  nextLabel,
  step,
  className,
}: CoachMarkContent & {
  step: Pick<CoachMarkStep, 'onNext' | 'onBack' | 'onSkip'>;
  className?: string;
}) {
  const { t } = useTranslation('common');
  const counter = t('coachMark.step', { current, total });
  return (
    <View
      className={cx('gap-3 rounded-card-large bg-surface p-5', className)}
      accessibilityLiveRegion="polite"
    >
      <View className="flex-row items-start justify-between gap-3">
        <View
          className="min-w-0 flex-1 gap-0.5"
          accessible
          accessibilityLabel={`${counter}. ${tourName}`}
        >
          <Text variant="footnote" tone="link" className="font-semibold uppercase tracking-wide">
            {counter}
          </Text>
          <Text variant="footnote" tone="secondary">
            {tourName}
          </Text>
        </View>
        <Button
          variant="link"
          label={t('coachMark.skip')}
          accessibilityLabel={t('coachMark.skipA11y')}
          onPress={step.onSkip}
          className="-mr-2 -mt-3 px-2"
        />
      </View>
      <View className="gap-1">
        <Text variant="title3" accessibilityRole="header" className="font-bold">
          {title}
        </Text>
        <Text variant="body" tone="secondary">
          {body}
        </Text>
      </View>
      <View className="flex-row flex-wrap items-center justify-between gap-3 pt-1">
        <StepDots current={current} total={total} />
        <View className="flex-row items-center gap-3">
          {step.onBack ? (
            <IconButton
              accessibilityLabel={t('coachMark.back')}
              icon={<ArrowLeft />}
              onPress={step.onBack}
              className="h-12 w-12 bg-fill"
            />
          ) : null}
          <Button label={nextLabel} onPress={step.onNext} className="px-7" />
        </View>
      </View>
    </View>
  );
}

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <View className="flex-row items-center gap-1.5" importantForAccessibility="no-hide-descendants">
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          className={cx('h-2 rounded-full', index + 1 === current ? 'w-6 bg-link' : 'w-2 bg-fill')}
        />
      ))}
    </View>
  );
}

/**
 * Si el elemento del paso no aparece en ninguna pantalla, la burbuja sale abajo, sin hueco, sobre
 * toda la app. Así siempre se puede seguir o saltar.
 */
function MissingTargetLayer() {
  const { step, targets } = useContext(CoachMarkContext);
  const present = step ? targets.has(step.targetId) : true;
  const stepKey = step?.key;
  const [missingKey, setMissingKey] = useState<string | null>(null);

  useEffect(() => {
    if (present || !stepKey) return undefined;
    const timer = setTimeout(() => setMissingKey(stepKey), MISSING_TARGET_MS);
    return () => clearTimeout(timer);
  }, [present, stepKey]);

  if (!step || present || missingKey !== step.key) return null;
  return <FallbackOverlay step={step} />;
}

function FallbackOverlay({ step }: { step: CoachMarkStep }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={() => true}
      accessibilityViewIsModal
    >
      <Scrim width={0} height={0} hole={null} />
      <PlacedBubble
        step={step}
        params={{}}
        placement={{ kind: 'bottom' }}
        bottomInset={insets.bottom}
        onHeight={() => undefined}
        ready
      />
    </View>
  );
}
