import * as path from 'path';
import NodeCache from 'node-cache';

const fileCache = new NodeCache();

// List of excluded file names
const excludedFileNames: Set<string> = new Set(['LICENSE']);

// List of excluded directories
const excludedDirectories: Set<string> = new Set(['translations/', 'node_modules', 'vendor']);

// Map of allowed file extensions and their corresponding languages
const allowedExtensions: Record<string, string> = {
  // JavaScript/TypeScript
  '. js': 'JavaScript',
  '.jsx': 'JavaScript',
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  
  // Java/Kotlin (Android)
  '.java': 'Java',
  '.kt': 'Kotlin',
  '.kts': 'Kotlin',
  
  // Python
  '.py': 'Python',
  
  // PHP
  '.php': 'PHP',
  '. blade.php': 'Blade',
  '. phtml': 'PHP',
  
  // C/C++/C#
  '.c': 'C',
  '.cpp': 'C++',
  '.cc': 'C++',
  '.h': 'C',
  '.hpp': 'C++',
  '.cs': 'C#',
  
  // Go
  '.go': 'Go',
  
  // Rust
  '.rs': 'Rust',
  
  // Ruby
  '.rb': 'Ruby',
  
  // Swift/Objective-C
  '.swift': 'Swift',
  '.m': 'Objective-C',
  '.mm': 'Objective-C++',
  
  // Web
  '.vue': 'Vue',
  '.svelte': 'Svelte',
  '. html': 'HTML',
  '.css': 'CSS',
  '.scss':  'SCSS',
  '.less': 'Less',
  
  // Data/Config
  '.sql': 'SQL',
  '.graphql': 'GraphQL',
  '. json': 'JSON',
  '.xml': 'XML',
  '.yaml': 'YAML',
  '.yml': 'YAML',
  
  // Template
  '.twig': 'Twig',
  
  // Shell
  '.sh': 'Shell',
  '.bash': 'Bash',
};

async function identifyFile(fileName: string): Promise<string | false> {
  const cachedLanguage = fileCache.get(fileName);
  if (cachedLanguage) {
    return cachedLanguage as string;
  }

  const directoryName = path.dirname(fileName);
  const baseFileName: string = path.basename(fileName);

  // Skip if file is hidden or directory is excluded
  if (baseFileName.startsWith('. ') || excludedDirectories.has(directoryName)) {
    return false;
  }

  // Skip if the file has an excluded name
  if (excludedFileNames.has(baseFileName)) {
    return false;
  }

  // Extract extension and check if it's in the list of allowed extensions
  const fileExtensionMatch = /(?:\.([^.]+))?$/.exec(baseFileName);
  const fileExtension: string = '.' + (fileExtensionMatch?.[1] ?? '');

  const language = allowedExtensions[fileExtension];

  if (language) {
    fileCache.set(fileName, language);
    return language;
  }

  return false;
}

export { identifyFile };