import { expect } from 'chai';
import { FileWatcher } from '../../../services/analyzer/file-watcher';
import { mockVSCode } from '../../../../mocks/vscode';
import sinon from 'sinon';

describe('FileWatcher - AC1: Deteccion de Modificaciones de Archivo', () => {
  let fileWatcher: FileWatcher;
  let mockContext: any;

  beforeEach(() => {
    // Mock del documento
    const mockDocument = {
      uri: mockVSCode.Uri.file('file:///test.ts'),
      getText: () => 'console.log("existing content");'
    };

    // Mock del ExtensionContext con el VS Code mock
    mockContext = {
      workspace: mockVSCode.workspace,
      window: mockVSCode.window,
      subscriptions: []
    };

    // Crear instancia de FileWatcher
    fileWatcher = new FileWatcher(mockContext);
  });

  afterEach(() => {
    sinon.restore();
    fileWatcher?.dispose();
  });

  it('debe detectar el cambio y registrar el evento', function() {
    // Simular un evento de cambio en el documento
    const mockChangeEvent = {
      document: mockVSCode.window.activeTextEditor!.document,
      contentChanges: [
        {
          text: 'console.log("new content");',
          range: {
            start: { line: 0, character: 0 },
            end: { line: 0, character: 0 }
          }
        }
      ]
    };

    // Llamar al método directamente para simular el evento
    (fileWatcher as any).handleDocumentChange(mockChangeEvent);

    // Verificar que el evento fue registrado
    const events = fileWatcher.getChangeEvents();
    expect(events).to.have.length(1);

    const firstEvent = events[0];
    expect(firstEvent.document.uri.toString()).to.equal('file:///test.ts');
    expect(firstEvent.content).to.equal('console.log("new content");');
    expect(firstEvent.changeType).to.equal('insertion');
  });

  it('debe identificar si el cambio representa una modificacion significativa', function() {
    // Verificar directamente con la función de utilidad
    const largeChange = 'function largeFunction() {\n  console.log("line 1");\n  console.log("line 2");\n  console.log("line 3");\n  console.log("line 4");\n  console.log("line 5");\n  console.log("line 6");\n  console.log("line 7");\n  console.log("line 8");\n  console.log("line 9");\n  console.log("line 10");\n  console.log("line 11");\n}';

    // Usar la función directamente para evitar problemas con los tipos de VS Code
    const isLarge = (fileWatcher as any).isLargeBlock(largeChange);
    expect(isLarge).to.be.true;
  });

  it('debe identificar bloques pequeños como no significativos', function() {
    // Verificar directamente con la función de utilidad
    const smallChange = 'console.log("hello");';

    // Usar la función directamente para evitar problemas con los tipos de VS Code
    const isLarge = (fileWatcher as any).isLargeBlock(smallChange);
    expect(isLarge).to.be.false;
  });

  it('debe identificar correctamente los eventos de pegado', function() {
    // Simular un evento de pegado con múltiples líneas
    const pasteContent = 'function test() {\n  console.log("test");\n  return "result";\n}';

    // Crear un evento mock simple que no requiera todos los tipos complejos de VS Code
    const mockChangeEvent = {
      document: mockVSCode.window.activeTextEditor!.document,
      contentChanges: [{
        text: pasteContent
      }]
    } as any;

    // Llamar al método de pegado
    (fileWatcher as any).handlePasteEvent(mockChangeEvent);

    // Verificar que el evento fue registrado como pegado
    const events = fileWatcher.getChangeEvents();
    expect(events).to.have.length(1);

    const firstEvent = events[0];
    expect(firstEvent.changeType).to.equal('paste');
    expect(firstEvent.isLargeBlock).to.be.true;
  });
});