// utils.js - Utility functions for data processing

/**
 * Parse European currency format (e.g., "19,95 EUR" -> 19.95)
 */
function parseEuropeanCurrency(value) {
    if (value === null || value === undefined || value === '' || value === 'nan') return 0;
    const str = String(value)
        .replace(/EUR/gi, '')
        .replace(/\s/g, '')
        .replace(/\./g, '')  // Remove thousand separators
        .replace(',', '.');   // Replace decimal comma with dot
    const num = parseFloat(str);
    return isNaN(num) ? 0 : num;
}

/**
 * Parse integer with default value
 */
function parseInteger(value, defaultVal = 0) {
    const num = parseInt(value);
    return isNaN(num) ? defaultVal : num;
}

/**
 * Parse date string in Europe/Madrid timezone
 */
function parseDate(dateStr) {
    if (!dateStr || dateStr === 'nan' || dateStr.trim() === '' || dateStr === '\t') return null;
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? null : date;
}

/**
 * Format currency with EUR symbol
 */
function formatCurrency(value) {
    if (value === null || value === undefined || isNaN(value)) return '€0.00';
    return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(value);
}

/**
 * Format percentage
 */
function formatPercent(value) {
    if (value === null || value === undefined || isNaN(value)) return '0.0%';
    return `${(value * 100).toFixed(1)}%`;
}

/**
 * Format date in Europe/Madrid timezone
 */
function formatDate(date) {
    if (!date) return '-';
    return new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

/**
 * Format date for display (short format)
 */
function formatDateShort(date) {
    if (!date) return '-';
    return new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(date);
}

/**
 * Find column value by multiple possible names (case-insensitive)
 */
function findColumn(row, possibleNames) {
    for (let name of possibleNames) {
        for (let key in row) {
            if (key.toLowerCase() === name.toLowerCase()) {
                return row[key];
            }
        }
    }
    return null;
}

/**
 * Check if value is blank or "nan"
 */
function isBlank(value) {
    return value === null || 
           value === undefined || 
           value === '' || 
           value === 'nan' || 
           value === '\t' ||
           (typeof value === 'string' && value.trim() === '');
}

/**
 * Download data as CSV file
 */
function downloadCSV(content, filename) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Escape CSV field
 */
function escapeCSV(field) {
    if (field === null || field === undefined) return '';
    const str = String(field);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

/**
 * Convert array of objects to CSV string
 */
function arrayToCSV(data, headers) {
    const csvHeaders = headers.join(',');
    const csvRows = data.map(row => {
        return headers.map(header => escapeCSV(row[header])).join(',');
    });
    return [csvHeaders, ...csvRows].join('\n');
}

/**
 * Show loading overlay
 */
function showLoading() {
    document.getElementById('loading-overlay').classList.remove('hidden');
}

/**
 * Hide loading overlay
 */
function hideLoading() {
    document.getElementById('loading-overlay').classList.add('hidden');
}

/**
 * Show element
 */
function show(elementId) {
    const el = document.getElementById(elementId);
    if (el) el.classList.remove('hidden');
}

/**
 * Hide element
 */
function hide(elementId) {
    const el = document.getElementById(elementId);
    if (el) el.classList.add('hidden');
}

/**
 * Get unique values from array
 */
function getUniqueValues(array, key) {
    const values = array.map(item => item[key]).filter(v => v !== null && v !== undefined && v !== '');
    return [...new Set(values)].sort();
}

/**
 * Group array by key
 */
function groupBy(array, key) {
    return array.reduce((groups, item) => {
        const value = item[key];
        if (!groups[value]) {
            groups[value] = [];
        }
        groups[value].push(item);
        return groups;
    }, {});
}

/**
 * Sum array values by key
 */
function sumBy(array, key) {
    return array.reduce((sum, item) => sum + (item[key] || 0), 0);
}

/**
 * Debounce function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Format number with thousand separators
 */
function formatNumber(value) {
    if (value === null || value === undefined || isNaN(value)) return '0';
    return new Intl.NumberFormat('es-ES').format(value);
}

/**
 * Calculate percentage
 */
function calculatePercentage(value, total) {
    if (total === 0) return 0;
    return (value / total) * 100;
}

/**
 * Round to decimal places
 */
function roundTo(value, decimals = 2) {
    return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}