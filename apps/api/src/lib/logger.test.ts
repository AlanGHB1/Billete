import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import { REDACT_PATHS } from './logger';

/** Captura lo que escribiría el logger, con la misma configuración de ocultamiento. */
function capture(write: (logger: pino.Logger) => void): string {
  const lines: string[] = [];
  const logger = pino(
    { redact: { paths: REDACT_PATHS, censor: '[oculto]' } },
    { write: (line: string) => lines.push(line) },
  );
  write(logger);
  return lines.join('');
}

describe('logger', () => {
  it('oculta datos personales aunque alguien los loguee sin querer', () => {
    const output = capture((logger) => {
      logger.info({ phone_e164: '+584125550134', user: { email: 'maria@example.com' } }, 'x');
      logger.info({ req: { headers: { authorization: 'Bearer secreto' } } }, 'y');
    });
    expect(output).not.toContain('+584125550134');
    expect(output).not.toContain('maria@example.com');
    expect(output).not.toContain('secreto');
    expect(output).toContain('[oculto]');
  });

  it('oculta también los datos del login', () => {
    const output = capture((logger) => {
      logger.info(
        { body: { phoneNumber: '+584125550134', firstName: 'María', lastName: 'Pérez' } },
        'x',
      );
      logger.info({ headers: { 'set-auth-token': 'token-secreto' } }, 'y');
    });
    expect(output).not.toContain('5550134');
    expect(output).not.toContain('María');
    expect(output).not.toContain('Pérez');
    expect(output).not.toContain('token-secreto');
  });

  it('no oculta los códigos de error', () => {
    const output = capture((logger) => logger.warn({ error: { code: 'NOT_FOUND' } }, 'z'));
    expect(output).toContain('NOT_FOUND');
  });
});
