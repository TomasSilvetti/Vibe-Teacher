// Setup for VS Code module mocking in tests
const path = require('path');
const fs = require('fs');

// Mock vscode module
const vscodeMock = {
  window: {
    activeTextEditor: null
  },
  workspace: {
    onDidChangeTextDocument: () => ({ dispose: () => {} }),
    createFileSystemWatcher: () => ({ dispose: () => {} })
  },
  Uri: {
    file: (filePath) => ({
      path: filePath,
      fsPath: filePath,
      toString: () => `file:///${filePath.replace(/\\/g, '/')}`,
      with: () => this
    })
  },
  Disposable: class {
    constructor() {}
    dispose() {}
  }
};

// Replace vscode module in require cache
const vscodePath = path.resolve(__dirname, 'node_modules/@types/vscode/index.d.ts');
const vscodeModulePath = path.resolve(__dirname, 'node_modules/vscode');
require.cache[vscodeModulePath] = {
  exports: vscodeMock,
  loaded: true,
  filename: vscodeModulePath,
  id: vscodeModulePath,
  children: []
};

// Set NODE_ENV to test
process.env.NODE_ENV = 'test';

// Export for use in tests
module.exports = vscodeMock;