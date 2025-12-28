// rollup.config.js
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import postcss from 'rollup-plugin-postcss';
import pkg from './package.json' with { type: 'json' };

const extensions = ['.js', '.jsx', '.ts', '.tsx'];

export default {
  input: 'src/index.ts',

  output: [
    {
      file: pkg.main,
      format: 'cjs',
      sourcemap: true,
      exports: 'named',
      interop: 'auto'
    },
    {
      file: pkg.module,
      format: 'es',
      sourcemap: true,
      exports: 'named'
    },
  ],

  // IMPORTANT: Exclure React complètement
  external: (id) => {
    return id === 'react' || 
           id === 'react-dom' || 
           id === 'react/jsx-runtime' ||
           id.startsWith('react/') ||
           id.startsWith('react-dom/');
  },

  plugins: [
    resolve({ 
      extensions,
      preferBuiltins: false,
      browser: true,
      // Ne pas bundler React
      skip: ['react', 'react-dom']
    }),

    commonjs({
      // Exclure React du processing CommonJS
      exclude: ['node_modules/react/**', 'node_modules/react-dom/**']
    }),

    typescript({
      tsconfig: './tsconfig.json',
      declaration: true,
      declarationDir: 'dist',
      exclude: ['**/*.test.*', '**/*.spec.*'],
      // Éviter les problèmes avec React
      compilerOptions: {
        jsx: 'react-jsx',
        jsxImportSource: 'react'
      }
    }),

    postcss({
      modules: true,
      extract: 'styles.css',
      minimize: true,
      sourceMap: true,
      // Éviter les conflits CSS
      inject: false
    }),
  ],
};