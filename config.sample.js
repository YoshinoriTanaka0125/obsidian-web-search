/**
 * Obsidian Vault Search - Configuration Template
 *
 * Usage:
 * 1. Copy this file to config.js
 * 2. Edit config.js with your environment settings
 * 3. config.js is gitignored (not synced between environments)
 */

const CONFIG = {
  // Obsidian Local REST API settings
  apiKey: 'YOUR_API_KEY_HERE',
  apiUrl: 'http://127.0.0.1:27123',

  // Path mappings: Obsidian vault path -> Windows absolute path
  // Adjust according to your environment
  pathMappings: {
    'projects/': 'C:\\Users\\USERNAME\\projects\\',
    'Claude/': 'C:\\Users\\USERNAME\\.claude\\',
    'Documents/': 'D:\\Users\\USERNAME\\OneDrive\\Documents\\'
  },

  // Default exclude folders (newline-separated in UI)
  excludeFolders: [],

  // Search result limit (0 = unlimited)
  resultLimit: 0
};
