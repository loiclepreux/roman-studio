export interface EnvironmentInformation {
  readonly applicationName: string;
  readonly version: string;
  readonly environment: 'development' | 'test' | 'production';
}

export function createEnvironment(
  version: string,
  environment: EnvironmentInformation['environment'],
): EnvironmentInformation {
  if (version.trim().length === 0) {
    throw new Error('The application version cannot be empty.');
  }

  return {
    applicationName: 'Roman Studio',
    version,
    environment,
  };
}

export function isDevelopmentEnvironment(information: EnvironmentInformation): boolean {
  return information.environment === 'development';
}
