/**
 * Obsidian Vault Search - Main Application
 */

// DOM Elements
const searchInput = document.getElementById('searchQuery');
const searchBtn = document.getElementById('searchBtn');
const resultsContainer = document.getElementById('resultsContainer');
const resultsHeader = document.getElementById('resultsHeader');
const resultsCount = document.getElementById('resultsCount');
const filteredCount = document.getElementById('filteredCount');
const apiKeyInput = document.getElementById('apiKey');
const apiUrlInput = document.getElementById('apiUrl');
const pathMappingsInput = document.getElementById('pathMappings');
const excludeFoldersInput = document.getElementById('excludeFolders');
const resultLimitInput = document.getElementById('resultLimit');
const folderFilterInput = document.getElementById('folderFilter');
const keywordFilterInput = document.getElementById('keywordFilter');
const excludeFilterInput = document.getElementById('excludeFilter');
const excludeFolderFilterInput = document.getElementById('excludeFolderFilter');
const toast = document.getElementById('toast');

// Store current search results for filtering
let currentResults = [];
let currentQuery = '';
let currentMode = 'keyword';

// Sidebar elements for resize
const sidebar = document.querySelector('.sidebar');
const resizeHandle = document.getElementById('resizeHandle');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Load settings: localStorage overrides config.js defaults
  const savedApiKey = localStorage.getItem('obsidian_api_key');
  const savedApiUrl = localStorage.getItem('obsidian_api_url');
  const savedPathMappings = localStorage.getItem('obsidian_path_mappings');
  const savedExcludeFolders = localStorage.getItem('obsidian_exclude_folders');
  const savedResultLimit = localStorage.getItem('obsidian_result_limit');
  const savedSidebarWidth = localStorage.getItem('obsidian_sidebar_width');

  // Apply config.js defaults first, then localStorage overrides
  if (typeof CONFIG !== 'undefined') {
    apiKeyInput.value = CONFIG.apiKey || '';
    apiUrlInput.value = CONFIG.apiUrl || '';
    pathMappingsInput.value = JSON.stringify(CONFIG.pathMappings || {}, null, 2);
    excludeFoldersInput.value = (CONFIG.excludeFolders || []).join('\n');
    resultLimitInput.value = CONFIG.resultLimit || '';
  }

  // Override with localStorage if available
  if (savedApiKey) apiKeyInput.value = savedApiKey;
  if (savedApiUrl) apiUrlInput.value = savedApiUrl;
  if (savedPathMappings) pathMappingsInput.value = savedPathMappings;
  if (savedExcludeFolders) excludeFoldersInput.value = savedExcludeFolders;
  if (savedResultLimit) resultLimitInput.value = savedResultLimit;
  if (savedSidebarWidth) sidebar.style.width = savedSidebarWidth;

  // Save settings on change
  apiKeyInput.addEventListener('change', () => {
    localStorage.setItem('obsidian_api_key', apiKeyInput.value);
  });
  apiUrlInput.addEventListener('change', () => {
    localStorage.setItem('obsidian_api_url', apiUrlInput.value);
  });
  pathMappingsInput.addEventListener('change', () => {
    localStorage.setItem('obsidian_path_mappings', pathMappingsInput.value);
  });
  excludeFoldersInput.addEventListener('change', () => {
    localStorage.setItem('obsidian_exclude_folders', excludeFoldersInput.value);
  });
  resultLimitInput.addEventListener('change', () => {
    localStorage.setItem('obsidian_result_limit', resultLimitInput.value);
  });

  // Enter key to search
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
  });

  // Sidebar resize functionality
  let isResizing = false;

  resizeHandle.addEventListener('mousedown', (e) => {
    isResizing = true;
    resizeHandle.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  });

  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    const newWidth = e.clientX;
    if (newWidth >= 200 && newWidth <= 500) {
      sidebar.style.width = newWidth + 'px';
    }
  });

  document.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      resizeHandle.classList.remove('dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      // Save sidebar width
      localStorage.setItem('obsidian_sidebar_width', sidebar.style.width);
    }
  });

  // Focus search input
  searchInput.focus();
});

/**
 * Get current search mode
 */
function getSearchMode() {
  const selected = document.querySelector('input[name="searchMode"]:checked');
  return selected ? selected.value : 'keyword';
}

/**
 * Get API configuration
 */
function getApiConfig() {
  let pathMappings = {};
  try {
    pathMappings = JSON.parse(pathMappingsInput.value);
  } catch (e) {
    console.error('Invalid path mappings JSON:', e);
  }

  // Parse exclude folders (newline separated)
  const excludeFolders = excludeFoldersInput.value
    .split('\n')
    .map(f => f.trim())
    .filter(f => f.length > 0);

  // Parse result limit (empty = unlimited)
  const resultLimit = parseInt(resultLimitInput.value) || 0;

  return {
    url: apiUrlInput.value.replace(/\/$/, ''), // Remove trailing slash
    key: apiKeyInput.value,
    pathMappings: pathMappings,
    excludeFolders: excludeFolders,
    resultLimit: resultLimit
  };
}

/**
 * Convert relative path to absolute path using mappings
 */
function toAbsolutePath(relativePath, pathMappings) {
  if (!relativePath) return relativePath;

  // Remove section anchor (#...) from path
  const pathWithoutAnchor = relativePath.split('#')[0];

  // Try to match and replace using path mappings
  for (const [prefix, replacement] of Object.entries(pathMappings)) {
    if (pathWithoutAnchor.startsWith(prefix)) {
      const remainder = pathWithoutAnchor.slice(prefix.length);
      // Convert forward slashes to backslashes in remainder
      const cleanRemainder = remainder.replace(/\//g, '\\');
      return replacement + cleanRemainder;
    }
  }

  // If no mapping matched, return original path with backslashes
  return pathWithoutAnchor.replace(/\//g, '\\');
}

/**
 * Show toast notification
 */
function showToast(message, isError = false) {
  toast.textContent = message;
  toast.className = isError ? 'toast error' : 'toast';
  toast.classList.remove('hidden');

  setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

/**
 * Show loading state
 */
function showLoading() {
  resultsContainer.innerHTML = '<div class="loading">検索中</div>';
  resultsHeader.classList.add('hidden');
  searchBtn.disabled = true;
}

/**
 * Show error message
 */
function showError(message) {
  resultsContainer.innerHTML = `<div class="error-message">${escapeHtml(message)}</div>`;
  resultsHeader.classList.add('hidden');
  searchBtn.disabled = false;
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Highlight matched text in snippet
 */
function highlightMatches(text, query) {
  if (!query) return escapeHtml(text);

  const escaped = escapeHtml(text);
  const words = query.split(/\s+/).filter(w => w.length > 0);

  let result = escaped;
  words.forEach(word => {
    const regex = new RegExp(`(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    result = result.replace(regex, '<mark>$1</mark>');
  });

  return result;
}

/**
 * Copy text to clipboard
 */
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('コピーしました！');
  } catch (err) {
    showToast('コピーに失敗しました', true);
  }
}

/**
 * Copy path from card's data attribute
 */
function copyPathFromCard(button) {
  const card = button.closest('.result-card');
  const path = decodeURIComponent(card.dataset.copyPath);
  copyToClipboard(path);
}

/**
 * Open file in Obsidian from card's data attribute
 */
function openObsidianFromCard(button) {
  const card = button.closest('.result-card');
  const path = decodeURIComponent(card.dataset.obsidianPath);
  const encoded = encodeURIComponent(path);
  window.open(`obsidian://open?file=${encoded}`, '_blank');
}

/**
 * Perform search
 */
async function performSearch() {
  const query = searchInput.value.trim();
  if (!query) {
    showToast('検索クエリを入力してください', true);
    searchInput.focus();
    return;
  }

  const config = getApiConfig();
  if (!config.key) {
    showToast('APIキーを設定してください', true);
    return;
  }

  const mode = getSearchMode();
  showLoading();

  try {
    let results;
    if (mode === 'semantic') {
      results = await searchSemantic(query, config);
    } else {
      results = await searchKeyword(query, config);
    }

    displayResults(results, query, mode, config);
  } catch (err) {
    console.error('Search error:', err);
    showError(`検索エラー: ${err.message}`);
  }
}

/**
 * Keyword search API call
 */
async function searchKeyword(query, config) {
  const url = `${config.url}/search/simple/?query=${encodeURIComponent(query)}&contextLength=200`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.key}`
    }
  });

  if (!res.ok) {
    throw new Error(`API Error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();

  // Transform to unified format
  return data.map(item => ({
    path: item.filename,
    title: item.filename.split('/').pop(),
    snippet: item.matches?.[0]?.context || '',
    score: item.score,
    type: 'keyword'
  }));
}

/**
 * Semantic search API call
 */
async function searchSemantic(query, config) {
  const url = `${config.url}/search/smart`;

  // Build request body with limit (default 200 if not specified)
  const limit = config.resultLimit > 0 ? config.resultLimit : 200;
  const requestBody = {
    query: query,
    filter: { limit: limit }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.key}`,
      'Content-Type': 'text/markdown'  // Important: MCP server format
    },
    body: JSON.stringify(requestBody)
  });

  if (!res.ok) {
    throw new Error(`API Error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();

  if (data.error) {
    throw new Error(data.error);
  }

  // Transform to unified format
  const results = data.results || data;
  return results.map(item => ({
    path: item.path,
    title: item.path.split('/').pop(),
    snippet: item.text || '',
    score: item.score,
    breadcrumbs: item.breadcrumbs,
    type: 'semantic'
  }));
}

/**
 * Display search results (stores results and applies filters)
 */
function displayResults(results, query, mode, config) {
  searchBtn.disabled = false;

  // Store results for filtering
  currentResults = results || [];
  currentQuery = query;
  currentMode = mode;

  // Keep filter inputs as-is (don't clear on new search)

  if (!results || results.length === 0) {
    resultsContainer.innerHTML = '<p class="placeholder-text">検索結果が見つかりませんでした</p>';
    resultsHeader.classList.add('hidden');
    return;
  }

  // Apply initial exclude folders filter and render
  applyFilters();
}

/**
 * Apply filters to current results
 */
function applyFilters() {
  const config = getApiConfig();
  // Normalize and split by comma for multiple values
  const normalizeFilter = (val) => val.trim().toLowerCase().replace(/\\/g, '/');
  const parseMultiple = (val) => val.split(',').map(v => normalizeFilter(v)).filter(v => v.length > 0);

  const folderFilters = parseMultiple(folderFilterInput.value);
  const keywordFilters = keywordFilterInput.value.split(',').map(v => v.trim().toLowerCase()).filter(v => v.length > 0);
  const excludeFilters = excludeFilterInput.value.split(',').map(v => v.trim().toLowerCase()).filter(v => v.length > 0);
  const excludeFolderFilters = parseMultiple(excludeFolderFilterInput.value);

  // Filter results
  let filtered = currentResults.filter(item => {
    // Get both relative path and absolute path for matching
    const relativePath = item.path.toLowerCase();
    const absolutePath = toAbsolutePath(item.path, config.pathMappings).toLowerCase().replace(/\\/g, '/');
    const allPaths = `${relativePath} ${absolutePath}`;
    const snippet = (item.snippet || '').toLowerCase();
    const title = item.title.toLowerCase();
    const searchText = `${allPaths} ${title} ${snippet}`;

    // Apply exclude folders from settings (default)
    for (const excludeFolder of config.excludeFolders) {
      const normalizedExclude = excludeFolder.toLowerCase().replace(/\\/g, '/');
      if (allPaths.includes(normalizedExclude)) {
        return false;
      }
    }

    // Apply exclude folder filters (dynamic, comma-separated)
    for (const ef of excludeFolderFilters) {
      if (allPaths.includes(ef)) {
        return false;
      }
    }

    // Apply folder filters (include - must match at least one if specified)
    if (folderFilters.length > 0) {
      const matchesAny = folderFilters.some(f => allPaths.includes(f));
      if (!matchesAny) return false;
    }

    // Apply keyword filters (include - must match ALL keywords)
    for (const kw of keywordFilters) {
      if (!searchText.includes(kw)) {
        return false;
      }
    }

    // Apply exclude filters (exclude if ANY matches)
    for (const ex of excludeFilters) {
      if (searchText.includes(ex)) {
        return false;
      }
    }

    return true;
  });

  // Update counts
  resultsCount.textContent = `${currentResults.length}件`;
  filteredCount.textContent = `${filtered.length}件`;
  resultsHeader.classList.remove('hidden');

  if (filtered.length === 0) {
    resultsContainer.innerHTML = '<p class="placeholder-text">フィルタ条件に一致する結果がありません</p>';
    return;
  }

  // Render filtered results
  renderResults(filtered, config.pathMappings);
}

/**
 * Render result cards
 */
function renderResults(results, pathMappings) {
  const html = results.map((item, index) => {
    const scoreDisplay = formatScore(item.score, item.type);
    const snippetHtml = highlightMatches(item.snippet, currentQuery);

    // Convert to absolute path (unified format for both search types)
    const absolutePath = toAbsolutePath(item.path, pathMappings);
    const pathHtml = absolutePath
      ? `<div class="result-breadcrumbs">📁 ${escapeHtml(absolutePath)}</div>`
      : '';

    // For copy button, use absolute path; for Obsidian, use relative path without anchor
    const copyPath = absolutePath || item.path;
    const obsidianPath = item.path.split('#')[0];

    return `
      <div class="result-card" data-copy-path="${encodeURIComponent(copyPath)}" data-obsidian-path="${encodeURIComponent(obsidianPath)}">
        <div class="result-header">
          <div class="result-title">📄 ${escapeHtml(item.title)}</div>
          <div class="result-score">${scoreDisplay}</div>
        </div>
        ${pathHtml}
        <div class="result-snippet">${snippetHtml}</div>
        <div class="result-actions">
          <button class="action-btn primary" onclick="copyPathFromCard(this)">
            📋 パスをコピー
          </button>
          <button class="action-btn" onclick="openObsidianFromCard(this)">
            📝 Obsidianで開く
          </button>
        </div>
      </div>
    `;
  }).join('');

  resultsContainer.innerHTML = html;
}

/**
 * Copy all visible result paths to clipboard
 */
async function copyAllPaths() {
  const cards = resultsContainer.querySelectorAll('.result-card');
  if (cards.length === 0) {
    showToast('コピーするパスがありません', true);
    return;
  }

  const paths = Array.from(cards).map(card =>
    decodeURIComponent(card.dataset.copyPath)
  );

  try {
    await navigator.clipboard.writeText(paths.join('\n'));
    showToast(`${paths.length}件のパスをコピーしました！`);
  } catch (err) {
    showToast('コピーに失敗しました', true);
  }
}

/**
 * Format score for display
 */
function formatScore(score, type) {
  if (score === undefined || score === null) return '';

  if (type === 'semantic') {
    // Semantic: 0-1 (higher is better)
    const percent = Math.round(score * 100);
    return `関連度: ${percent}%`;
  } else {
    // Keyword: negative value (lower absolute value is better)
    // Just show raw score for now
    return `スコア: ${Math.round(score)}`;
  }
}

/**
 * Reset all filter inputs
 */
function resetFilters() {
  folderFilterInput.value = '';
  keywordFilterInput.value = '';
  excludeFilterInput.value = '';
  excludeFolderFilterInput.value = '';

  // Re-apply filters to show all results
  if (currentResults.length > 0) {
    applyFilters();
  }

  showToast('フィルタをリセットしました');
}
