import { describe, expect, it } from 'vitest';

import { createEnvironment, isDevelopmentEnvironment } from './environment';

describe('Roman Studio - Technical environment', () => {
  it('should create a development environment', () => {
    const result = createEnvironment('0.1.0', 'development');

    expect(result).toEqual({
      applicationName: 'Roman Studio',
      version: '0.1.0',
      environment: 'development',
    });
  });

  it('should create a test environment', () => {
    const result = createEnvironment('0.1.0', 'test');

    expect(result.environment).toBe('test');
  });

  it('should create a production environment', () => {
    const result = createEnvironment('0.1.0', 'production');

    expect(result.environment).toBe('production');
  });

  it('should reject an empty version', () => {
    expect(() => createEnvironment('', 'test')).toThrow('The application version cannot be empty.');
  });

  it('should reject a whitespace-only version', () => {
    expect(() => createEnvironment('   ', 'test')).toThrow(
      'The application version cannot be empty.',
    );
  });

  it('should identify a development environment', () => {
    const result = createEnvironment('0.1.0', 'development');

    expect(isDevelopmentEnvironment(result)).toBe(true);
  });

  it('should not identify a test environment as development', () => {
    const result = createEnvironment('0.1.0', 'test');

    expect(isDevelopmentEnvironment(result)).toBe(false);
  });

  it('should not identify a production environment as development', () => {
    const result = createEnvironment('0.1.0', 'production');

    expect(isDevelopmentEnvironment(result)).toBe(false);
  });
});
