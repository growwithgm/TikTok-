// parser.js - CSV parsing functionality

/**
 * Parse CSV text into array of objects
 */
function parseCSV(text) {
    const lines = text.split(/\r?\n/);
    if (lines.length === 0) return { headers: [], data: [] };
    
    const headers = parseCSVLine(lines[0]);
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line === '') continue;
        
        const values = parseCSVLine(line);
        if (values.length === 0) continue;
        
        const row = {};
        headers.forEach((header, index) => {
            row[header] = values[index] || '';
        });
        data.push(row);
    }

    return { headers, data };
}

/**
 * Parse a single CSV line, handling quotes properly
 */
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    let i = 0;

    while (i < line.length) {
        const char = line[i];
        const nextChar = line[i + 1];

        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                // Escaped quote
                current += '"';
                i += 2;
            } else {
                // Toggle quote state
                inQuotes = !inQuotes;
                i++;
            }
        } else if (char === ',' && !inQuotes) {
            // Field separator
            result.push(current.trim());
            current = '';
            i++;
        } else {
            // Regular character
            current += char;
            i++;
        }
    }
    
    // Add the last field
    result.push(current.trim());
    
    return result;
}

/**
 * Validate required columns exist in data
 */
function validateColumns(data, requiredColumns, fileName) {
    const errors = [];
    const warnings = [];
    
    if (!data || data.length === 0) {
        errors.push({
            type: 'error',
            message: `${fileName} is empty or could not be parsed`,
            file: fileName
        });
        return { errors, warnings };
    }
    
    const headers = Object.keys(data[0]);
    const headersLower = headers.map(h => h.toLowerCase());
    
    requiredColumns.forEach(col => {
        const found = headersLower.includes(col.toLowerCase());
        if (!found) {
            errors.push({
                type: 'error',
                message: `${fileName} missing required column: "${col}"`,
                file: fileName,
                column: col
            });
        }
    });
    
    return { errors, warnings };
}

/**
 * Get column statistics
 */
function getColumnStats(data, columnName) {
    const values = data.map(row => row[columnName]).filter(v => !isBlank(v));
    return {
        total: data.length,
        filled: values.length,
        empty: data.length - values.length,
        fillRate: (values.length / data.length * 100).toFixed(1) + '%'
    };
}

/**
 * Detect column types
 */
function detectColumnType(data, columnName) {
    const sample = data
        .map(row => row[columnName])
        .filter(v => !isBlank(v))
        .slice(0, 100);
    
    if (sample.length === 0) return 'empty';
    
    // Check if numeric
    const numericCount = sample.filter(v => !isNaN(parseEuropeanCurrency(v))).length;
    if (numericCount / sample.length > 0.8) return 'numeric';
    
    // Check if date
    const dateCount = sample.filter(v => !isNaN(new Date(v).getTime())).length;
    if (dateCount / sample.length > 0.8) return 'date';
    
    // Check if boolean
    const boolValues = ['true', 'false', 'yes', 'no', '0', '1'];
    const boolCount = sample.filter(v => boolValues.includes(String(v).toLowerCase())).length;
    if (boolCount / sample.length > 0.8) return 'boolean';
    
    return 'text';
}