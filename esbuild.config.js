const esbuild = require('esbuild');

const isWatchMode = process.argv.includes('--watch');
const isProduction = process.env.NODE_ENV === 'production';

const buildOptions = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'out/extension.js',
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  sourcemap: true,
  minify: isProduction, // Minificar solo en producción
  treeShaking: true, // Eliminar código no usado
  logLevel: 'info',
};

if (isWatchMode) {
  buildOptions.watch = {
    onRebuild(error, result) {
      if (error) {
        console.error('watch build failed:', error);
      } else {
        console.log('watch build succeeded:', result);
      }
    },
  };
}

esbuild.build(buildOptions).catch(() => process.exit(1));