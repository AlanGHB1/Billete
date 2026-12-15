import '../lib/i18n';
import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { renderWithTheme } from '../test-utils';
import { ChannelPicker } from './ChannelPicker';
import { Checkbox } from './Checkbox';
import { CountdownLink, formatCountdown } from './CountdownLink';
import { Field } from './Field';
import { Header } from './Header';
import { OtpInput } from './OtpInput';
import { PhoneField } from './PhoneField';
import { Text } from './Text';

describe('Header', () => {
  it('«Atrás» y «Cerrar» son botones con nombre', async () => {
    const onBack = jest.fn();
    const onClose = jest.fn();
    await renderWithTheme(<Header onBack={onBack} onClose={onClose} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Field', () => {
  it('se escribe y muestra el error con texto', async () => {
    const onChange = jest.fn();
    await renderWithTheme(
      <Field label="Tu nombre" onChangeText={onChange} error="Escribe tu nombre." />,
    );
    await fireEvent.changeText(screen.getByLabelText('Tu nombre'), 'María');
    expect(onChange).toHaveBeenCalledWith('María');
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe tu nombre.');
  });
});

describe('PhoneField', () => {
  it('el prefijo abre la elección de país y el número se escribe', async () => {
    const onPressDialCode = jest.fn();
    const onChange = jest.fn();
    await renderWithTheme(
      <PhoneField
        label="Tu teléfono"
        dialCode="+58"
        dialCodeLabel="Prefijo +58, cambiar país"
        onPressDialCode={onPressDialCode}
        value=""
        onChangeText={onChange}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Prefijo +58, cambiar país' }));
    expect(onPressDialCode).toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Tu teléfono'), '412 555 0134');
    expect(onChange).toHaveBeenCalledWith('412 555 0134');
  });

  it('avisa a la pantalla al entrar y salir del campo, sin perder su propio borde de foco', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await renderWithTheme(
      <PhoneField
        label="Tu teléfono"
        dialCode="+58"
        dialCodeLabel="Prefijo +58, cambiar país"
        onPressDialCode={() => undefined}
        value=""
        onChangeText={() => undefined}
        onFocus={onFocus}
        onBlur={onBlur}
      />,
    );
    const input = screen.getByLabelText('Tu teléfono');
    await fireEvent(input, 'focus');
    expect(onFocus).toHaveBeenCalled();
    await fireEvent(input, 'blur');
    expect(onBlur).toHaveBeenCalled();
  });
});

function CheckboxDemo({ onLink }: { onLink: () => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <Checkbox
      checked={checked}
      onChange={setChecked}
      accessibilityLabel="Acepto los Términos y la Política de privacidad"
    >
      Acepto los{' '}
      <Text tone="link" onPress={onLink}>
        Términos
      </Text>
    </Checkbox>
  );
}

describe('Checkbox', () => {
  it('se marca y se desmarca; el enlace se toca aparte', async () => {
    const onLink = jest.fn();
    await renderWithTheme(<CheckboxDemo onLink={onLink} />);
    const box = screen.getByRole('checkbox', {
      name: 'Acepto los Términos y la Política de privacidad',
    });
    expect(box).not.toBeChecked();
    await fireEvent.press(box);
    expect(box).toBeChecked();
    await fireEvent.press(box);
    expect(box).not.toBeChecked();

    await fireEvent.press(screen.getByText('Términos'));
    expect(onLink).toHaveBeenCalled();
    expect(box).not.toBeChecked();
  });

  it('tocar la zona del texto también marca la casilla', async () => {
    await renderWithTheme(<CheckboxDemo onLink={() => undefined} />);
    // La zona mide 44 pt o más (min-h-11); en los tests no se aplican los estilos de NativeWind.
    await fireEvent.press(screen.getByTestId('checkbox-label'));
    expect(screen.getByRole('checkbox')).toBeChecked();
  });
});

function OtpDemo() {
  const [code, setCode] = useState('');
  return (
    <OtpInput
      label="Código que te llegó por mensaje"
      progressLabel={(n, total) => `${n} de ${total} dígitos`}
      value={code}
      onChange={setCode}
    />
  );
}

describe('OtpInput', () => {
  it('solo acepta 6 dígitos y se puede pegar el código entero', async () => {
    await renderWithTheme(<OtpDemo />);
    const input = screen.getByLabelText('Código que te llegó por mensaje');
    await fireEvent.changeText(input, '48 2a917355');
    expect(input).toHaveDisplayValue('482917');
    expect(screen.getByText('4')).toBeOnTheScreen();
    expect(screen.getByText('7')).toBeOnTheScreen();
    expect(input).toHaveAccessibilityValue({ text: '6 de 6 dígitos' });
  });

  it('pegar el código con un espacio no pierde el último dígito', async () => {
    await renderWithTheme(<OtpDemo />);
    const input = screen.getByLabelText('Código que te llegó por mensaje');
    // Sin límite nativo de largo: lo cortaría antes de quitar el espacio.
    expect(input.props.maxLength).toBeUndefined();
    await fireEvent.changeText(input, '123 456');
    expect(input).toHaveDisplayValue('123456');
  });
});

describe('ChannelPicker', () => {
  it('elige WhatsApp o SMS', async () => {
    const onChange = jest.fn();
    await renderWithTheme(
      <ChannelPicker
        label="¿Por dónde te mandamos el código?"
        options={[
          { value: 'whatsapp', label: 'WhatsApp', icon: () => null },
          { value: 'sms', label: 'SMS', icon: () => null },
        ]}
        value="whatsapp"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('radio', { name: 'WhatsApp' })).toBeSelected();
    await fireEvent.press(screen.getByRole('radio', { name: 'SMS' }));
    expect(onChange).toHaveBeenCalledWith('sms');
  });
});

describe('CountdownLink', () => {
  it('escribe el tiempo como 0:25', () => {
    expect(formatCountdown(25)).toBe('0:25');
    expect(formatCountdown(65)).toBe('1:05');
  });

  it('está apagado 30 segundos y luego se puede tocar', async () => {
    jest.useFakeTimers();
    const onPress = jest.fn();
    await renderWithTheme(
      <CountdownLink
        label="Mandar el código otra vez"
        waitingLabel={(time) => `Mandar el código otra vez (${time})`}
        onPress={onPress}
      />,
    );
    expect(screen.getByRole('button', { name: 'Mandar el código otra vez (0:30)' })).toBeDisabled();
    await act(() => jest.advanceTimersByTime(30_000));
    const link = screen.getByRole('button', { name: 'Mandar el código otra vez' });
    expect(link).toBeEnabled();
    await fireEvent.press(link);
    expect(onPress).toHaveBeenCalled();
    jest.useRealTimers();
  });
});
