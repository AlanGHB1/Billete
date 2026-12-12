import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../test-utils';
import { ChatBubble } from './icons';
import { Grid, Home, Wallet } from './icons/app';
import { TabBar, type TabBarItem } from './TabBar';

const ITEMS: TabBarItem[] = [
  { key: 'inicio', label: 'Inicio', icon: (color) => <Home color={color} /> },
  { key: 'trabajos', label: 'Trabajos', icon: (color) => <Grid color={color} /> },
  { key: 'mi-dinero', label: 'Mi dinero', icon: (color) => <Wallet color={color} /> },
];
const ASIDE: TabBarItem = {
  key: 'ayuda',
  label: 'Ayuda',
  icon: (color) => <ChatBubble color={color} />,
};

describe('TabBar', () => {
  it('muestra cada pestaña y anuncia cuál está elegida', async () => {
    await renderWithTheme(
      <TabBar items={ITEMS} aside={ASIDE} activeKey="trabajos" onSelect={() => undefined} />,
    );
    expect(screen.getByRole('tab', { name: 'Trabajos' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Inicio' })).not.toBeSelected();
    expect(screen.getByRole('tab', { name: 'Mi dinero' })).not.toBeSelected();
    expect(screen.getByRole('tab', { name: 'Ayuda' })).not.toBeSelected();
  });

  it('la pestaña aparte también puede ser la elegida', async () => {
    await renderWithTheme(
      <TabBar items={ITEMS} aside={ASIDE} activeKey="ayuda" onSelect={() => undefined} />,
    );
    expect(screen.getByRole('tab', { name: 'Ayuda' })).toBeSelected();
  });

  it('avisa qué pestaña se tocó', async () => {
    const onSelect = jest.fn();
    await renderWithTheme(
      <TabBar items={ITEMS} aside={ASIDE} activeKey="inicio" onSelect={onSelect} />,
    );
    await fireEvent.press(screen.getByRole('tab', { name: 'Mi dinero' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Ayuda' }));
    expect(onSelect).toHaveBeenNthCalledWith(1, 'mi-dinero');
    expect(onSelect).toHaveBeenNthCalledWith(2, 'ayuda');
  });
});
