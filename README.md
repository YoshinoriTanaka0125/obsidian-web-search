# Obsidian Web Search

A web-based search interface for Obsidian vaults using the Local REST API and Smart Connections plugins.

## Features

- **Dual Search Modes**: Keyword search and Semantic search (via Smart Connections)
- **Real-time Filtering**: Filter results by folder, keyword, or exclusion patterns
- **Path Mapping**: Convert Obsidian paths to local file system paths
- **Copy & Open**: Copy file paths or open directly in Obsidian
- **Responsive UI**: 2-column layout with resizable sidebar
- **Settings Persistence**: All settings saved to localStorage

## Requirements

- [Obsidian](https://obsidian.md/) with the following plugins:
  - [Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api) - Required
  - [Smart Connections](https://github.com/brianpetro/obsidian-smart-connections) - Optional (for semantic search)

## Setup

1. Install and enable the Local REST API plugin in Obsidian
2. Configure the plugin to use HTTP mode (port 27123)
3. Copy your API key from the plugin settings
4. Copy `config.sample.js` to `config.js`
5. Edit `config.js` with your API key and path mappings
6. Open `index.html` in a web browser

## Configuration

Settings are stored in `config.js` (not synced between environments).

### config.js Example
```javascript
const CONFIG = {
  apiKey: 'your-api-key-here',
  apiUrl: 'http://127.0.0.1:27123',
  pathMappings: {
    'projects/': 'C:\\Users\\USERNAME\\projects\\',
    'Documents/': 'D:\\Users\\USERNAME\\Documents\\'
  },
  excludeFolders: [],
  resultLimit: 0  // 0 = unlimited
};
```

### Path Mappings
JSON object to convert Obsidian paths to local paths:
```json
{
  "": "D:\\Obsidian\\MainVault\\"
}
```

### Exclude Folders
List folders to exclude from search results (one per line):
```
Templates/
Archive/
.obsidian/
```

## Filter Options

| Filter | Logic | Example |
|--------|-------|---------|
| Folder Filter | OR (any match) | `projects, notes` |
| Keyword Filter | AND (all match) | `react, hooks` |
| Exclude Keywords | OR (any excludes) | `draft, wip` |
| Exclude Folders | OR (any excludes) | `archive, temp` |

- Supports comma-separated multiple values
- Backslash and forward slash both work for folder paths

## Known Limitations

- **Semantic Search**: Limited to ~20 results due to Smart Connections plugin internal limitation
- **Keyword Search**: No result limit

## Screenshots

![Search Interface](docs/screenshot.png)

## License

MIT

## Author

yoshinori tanaka
