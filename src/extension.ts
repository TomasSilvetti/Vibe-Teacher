import * as vscode from 'vscode';

// This method is called when your extension is activated
export function activate(context: vscode.ExtensionContext) {
    console.log('VibeTeacher extension is now active!');

    // Create a status bar item
    const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.text = '$(question) VibeTeacher';
    statusBarItem.tooltip = 'VibeTeacher - Learn from AI-generated code';
    statusBarItem.command = 'vibeteacher.showQuiz';
    statusBarItem.show();

    // Register commands
    const showQuizCommand = vscode.commands.registerCommand('vibeteacher.showQuiz', () => {
        vscode.window.showInformationMessage('VibeTeacher: Quiz feature coming soon!');
    });

    const checkAnswerCommand = vscode.commands.registerCommand('vibeteacher.checkAnswer', () => {
        vscode.window.showInformationMessage('VibeTeacher: Answer checking coming soon!');
    });

    const showHintCommand = vscode.commands.registerCommand('vibeteacher.showHint', () => {
        vscode.window.showInformationMessage('VibeTeacher: Hints coming soon!');
    });

    // Create tree view provider for sidebar
    class VibeTeacherTreeProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
        getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
            return element;
        }

        getChildren(element?: vscode.TreeItem): Thenable<vscode.TreeItem[]> {
            if (!element) {
                // Root items
                return Promise.resolve([
                    new vscode.TreeItem('🎯 Active Quiz', vscode.TreeItemCollapsibleState.None),
                    new vscode.TreeItem('📊 Progress', vscode.TreeItemCollapsibleState.None),
                    new vscode.TreeItem('⚙️ Settings', vscode.TreeItemCollapsibleState.None)
                ]);
            }
            return Promise.resolve([]);
        }
    }

    const treeDataProvider = new VibeTeacherTreeProvider();
    const treeView = vscode.window.createTreeView('vibeteacher.sidebar', {
        treeDataProvider
    });

    // Register all disposables
    context.subscriptions.push(
        statusBarItem,
        showQuizCommand,
        checkAnswerCommand,
        showHintCommand,
        treeView
    );
}

// This method is called when your extension is deactivated
export function deactivate() {
    console.log('VibeTeacher extension deactivated');
}