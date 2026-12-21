import { spawn } from 'child_process';

type TwentyCliError = {
  code: string;
  message: string;
};

export type TwentyCliResult = { ok: true; data: unknown } | { ok: false; error: TwentyCliError };

/** Lance le CLI Twenty du projet et lit son résultat JSON. */
export function runTwenty(cliArguments: string[]): Promise<TwentyCliResult> {
  const executable = process.env.TWENTY_CLI ?? 'node_modules/.bin/twenty';

  return new Promise((resolve, reject) => {
    const child = spawn(executable, [...cliArguments, '--json'], {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let stdout = '';

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.on('error', reject);
    child.on('close', (exitCode) => {
      try {
        resolve(JSON.parse(stdout));
      } catch {
        reject(
          new Error(
            `${executable} ${cliArguments.join(' ')} : code ${exitCode}, sans résultat JSON.`,
          ),
        );
      }
    });
  });
}
