// renderer.js - UI rendering and visualization

class UIRenderer {
    constructor() {
        this.charts = {};
    }

    /**
     * Render validation panel
     */
    renderValidation(issues) {
        const container = document.getElementById('validation-content');
        container.innerHTML = '';

        if (issues.length === 0) {
            container.innerHTML = '<div class="validation-item validation-success"><i class="fas fa-check-circle"></i> No issues found</div>';
            return;
        }

        issues.forEach(issue => {
            const div = document.createElement('div');
            div.className = `validation-item validation-${issue.type}`;
            
            const icon = issue.icon || this.getValidationIcon(issue.type);
            div.innerHTML = `<i class="fas ${icon}"></i> <span>${issue.message}</span>`;
            
            if (issue.filter || issue.orderId) {
                div.style.cursor = 'pointer';
                div.onclick = () => this.handleValidationClick(issue);
            }
            
            container.appendChild(div);
        });

        show('validation-panel');
    }

    /**
     * Get icon for validation type
     */
    getValidationIcon(type) {
        const icons = {
            'success': 'fa-check-circle',
            'warning': 'fa-exclamation-triangle',
            'error': 'fa-times-circle',
            'info': 'fa-info-circle'
        };
        return icons[type] || 'fa-info-circle';
    }

    /**
     * Handle validation item click
     */
    handleValidationClick(issue) {
        // Could implement filtering based on validation issue
        console.log('Validation issue clicked:', issue);
    }

    /**
     * Render summary cards
     */
    renderSummaryCards(orders) {
        const container = document.getElementById('summary-cards');
        container.innerHTML = '';

        const metrics = this.calculateMetrics(orders);
        const cards = this.createSummaryCards(metrics);

        cards.forEach(card => {
            const cardEl = this.createCardElement(card);
            container.appendChild(cardEl);
        });
    }

    /**
     * Calculate metrics from orders
     */
    calculateMetrics(orders) {
        return {
            grossRevenue: sumBy(orders, 'customerRevenue'),
            platformDiscounts: sumBy(orders, 'platformDiscounts'),
            sellerDiscounts: sumBy(orders, 'sellerDiscounts'),
            settlement: sumBy(orders, 'settlementNet'),
            totalCOGS: sumBy(orders, 'totalCOGS'),
            totalFees: sumBy(orders, 'fees'),
            profit: sumBy(orders, 'profit'),
            orderCount: orders.length,
            units: sumBy(orders, 'quantity'),
            vatBase: sumBy(orders, 'vatBase'),
            vatDue: sumBy(orders, 'vatDue'),
            customerShipping: sumBy(orders, 'customerShippingPaid'),
            sellerShipping: sumBy(orders, 'sellerShippingCost'),
            tikTokShipping: sumBy(orders, 'tikTokShippingSubsidy'),
            freeSamplesCount: orders.filter(o => o.freeSample).length,
            freeSamplesCOGS: sumBy(orders.filter(o => o.freeSample), 'totalCOGS')
        };
    }

    /**
     * Create summary card configurations
     */
    createSummaryCards(m) {
        const avgOrderValue = m.orderCount > 0 ? m.grossRevenue / m.orderCount : 0;
        const marginPct = m.settlement > 0 ? m.profit / m.settlement : 0;

        return [
            {
                title: 'Gross Revenue',
                value: formatCurrency(m.grossRevenue),
                subtitle: `${m.orderCount} orders`,
                icon: 'fa-money-bill-wave',
                color: 'primary'
            },
            {
                title: 'Platform Discounts',
                value: formatCurrency(m.platformDiscounts),
                icon: 'fa-tags',
                color: 'warning'
            },
            {
                title: 'Seller Discounts',
                value: formatCurrency(m.sellerDiscounts),
                icon: 'fa-tag',
                color: 'warning'
            },
            {
                title: 'Settlement Net',
                value: formatCurrency(m.settlement),
                subtitle: 'After refunds',
                icon: 'fa-hand-holding-usd',
                color: 'success'
            },
            {
                title: 'Total COGS',
                value: formatCurrency(m.totalCOGS),
                icon: 'fa-industry',
                color: 'info'
            },
            {
                title: 'Total Fees',
                value: formatCurrency(m.totalFees),
                icon: 'fa-receipt',
                color: 'error'
            },
            {
                title: 'Profit',
                value: formatCurrency(m.profit),
                subtitle: `Margin: ${formatPercent(marginPct)}`,
                icon: 'fa-chart-line',
                color: m.profit >= 0 ? 'success' : 'error'
            },
            {
                title: 'Avg Order Value',
                value: formatCurrency(avgOrderValue),
                subtitle: `${formatNumber(m.units)} units`,
                icon: 'fa-shopping-cart',
                color: 'info'
            },
            {
                title: 'VAT Base',
                value: formatCurrency(m.vatBase),
                subtitle: 'Items subtotal',
                icon: 'fa-file-invoice',
                color: 'secondary'
            },
            {
                title: 'VAT Due',
                value: formatCurrency(m.vatDue),
                subtitle: '21% of base',
                icon: 'fa-calculator',
                color: 'secondary'
            },
            {
                title: 'Shipping: Customer',
                value: formatCurrency(m.customerShipping),
                icon: 'fa-user',
                color: 'info'
            },
            {
                title: 'Shipping: Seller',
                value: formatCurrency(m.sellerShipping),
                icon: 'fa-store',
                color: 'warning'
            },
            {
                title: 'Shipping: TikTok',
                value: formatCurrency(m.tikTokShipping),
                icon: 'fab fa-tiktok',
                color: 'primary'
            },
            {
                title: 'Free Samples',
                value: formatNumber(m.freeSamplesCount),
                subtitle: `COGS: ${formatCurrency(m.freeSamplesCOGS)}`,
                icon: 'fa-gift',
                color: 'secondary'
            }
        ];
    }

    /**
     * Create card DOM element
     */
    createCardElement(card) {
        const div = document.createElement('div');
        div.className = 'summary-card';
        
        div.innerHTML = `
            <div class="summary-card-header">
                <div class="summary-card-icon">
                    <i class="fas ${card.icon}"></i>
                </div>
            </div>
            <div class="summary-card-title">${card.title}</div>
            <div class="summary-card-value">${card.value}</div>
            ${card.subtitle ? `<div class="summary-card-subtitle">${card.subtitle}</div>` : ''}
        `;
        
        return div;
    }

    /**
     * Render policy box
     */
    renderPolicyBox(orders) {
        const over20 = orders.filter(o => o.itemSubtotalAfterDiscount > 20);
        const under20 = orders.filter(o => o.itemSubtotalAfterDiscount <= 20);

        const over20Shipping = sumBy(over20, 'sellerShippingCost');
        const under20Shipping = sumBy(under20, 'customerShippingPaid');

        const policyDiscrepancies = orders.filter(o => 
            o.policyOverride && Math.abs(o.originalShipping - 4.95) > 0.02
        ).length;

        const html = `
            <h3 class="section-title">
                <i class="fas fa-shipping-fast"></i>
                20 EUR Shipping Policy Summary
            </h3>
            <div class="policy-stats">
                <div class="policy-stat">
                    <strong><i class="fas fa-arrow-up"></i> Orders > €20 Items</strong>
                    <div class="policy-stat-value">${over20.length}</div>
                    <div>Seller shipping: ${formatCurrency(over20Shipping)}</div>
                </div>
                <div class="policy-stat">
                    <strong><i class="fas fa-arrow-down"></i> Orders ≤ €20 Items</strong>
                    <div class="policy-stat-value">${under20.length}</div>
                    <div>Customer shipping: ${formatCurrency(under20Shipping)}</div>
                </div>
                <div class="policy-stat">
                    <strong><i class="fas fa-exclamation-circle"></i> Discrepancies</strong>
                    <div class="policy-stat-value">${policyDiscrepancies}</div>
                    ${policyDiscrepancies > 0 ? 
                        '<span class="badge badge-warning"><i class="fas fa-flag"></i> Review</span>' : 
                        '<span class="badge badge-success"><i class="fas fa-check"></i> All Good</span>'}
                </div>
            </div>
        `;

        document.getElementById('policy-box').innerHTML = html;
    }

    /**
     * Render orders table
     */
    renderOrdersTable(orders) {
        const tbody = document.getElementById('orders-tbody');
        tbody.innerHTML = '';

        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="20" class="text-center" style="padding: 2rem;">No orders match the current filters</td></tr>';
            return;
        }

        orders.forEach(order => {
            const tr = document.createElement('tr');
            tr.className = 'expandable-row';
            
            const flags = this.createOrderFlags(order);

            tr.innerHTML = `
                <td><strong>${order.orderId}</strong></td>
                <td>${order.orderStatus}</td>
                <td>${formatDateShort(order.deliveredTime)}</td>
                <td>${formatCurrency(order.settlementNet)}</td>
                <td class="${order.profit >= 0 ? 'text-success' : 'text-error'}">${formatCurrency(order.profit)}</td>
                <td>${formatPercent(order.marginPct)}</td>
                <td>${formatCurrency(order.itemSubtotalAfterDiscount)}</td>
                <td>${formatCurrency(order.customerRevenue)}</td>
                <td>${formatCurrency(order.platformDiscounts)}</td>
                <td>${formatCurrency(order.sellerDiscounts)}</td>
                <td>${formatCurrency(order.fees)}</td>
                <td>${formatCurrency(order.totalCOGS)}</td>
                <td>${formatCurrency(order.refundAmount)}</td>
                <td>${formatCurrency(order.vatBase)}</td>
                <td>${formatCurrency(order.vatDue)}</td>
                <td>${formatCurrency(order.customerShippingPaid)}</td>
                <td>${formatCurrency(order.sellerShippingCost)}</td>
                <td>${formatCurrency(order.tikTokShippingSubsidy)}</td>
                <td>${flags}</td>
                <td><button class="btn btn-secondary btn-small" onclick="exportOrderRow('${order.orderId}')"><i class="fas fa-download"></i></button></td>
            `;

            tr.onclick = (e) => {
                if (!e.target.classList.contains('btn')) {
                    this.toggleOrderDrilldown(order, tr);
                }
            };

            tbody.appendChild(tr);
        });
    }

    /**
     * Create order flags HTML
     */
    createOrderFlags(order) {
        const flags = [];
        
        if (order.freeSample) {
            flags.push('<span class="badge badge-info"><i class="fas fa-gift"></i> Free</span>');
        }
        if (order.shippingMismatch) {
            flags.push('<span class="badge badge-warning"><i class="fas fa-exclamation-triangle"></i> Ship</span>');
        }
        if (order.deliveredSuccessful) {
            flags.push('<span class="badge badge-success"><i class="fas fa-check"></i> Delivered</span>');
        }
        if (order.refundAmount > 0) {
            flags.push('<span class="badge badge-error"><i class="fas fa-undo"></i> Refund</span>');
        }
        
        return flags.join(' ');
    }

    /**
     * Toggle order drilldown
     */
    toggleOrderDrilldown(order, rowElement) {
        const nextRow = rowElement.nextElementSibling;
        if (nextRow && nextRow.classList.contains('drilldown-row')) {
            nextRow.remove();
            return;
        }

        const drilldownTr = document.createElement('tr');
        drilldownTr.className = 'drilldown-row';
        
        let html = '<td colspan="20"><div style="padding: 1rem;"><strong>Line Items:</strong><br><br>';
        html += '<table class="drilldown-table">';
        html += `<thead><tr>
            <th>SKU ID</th>
            <th>Seller SKU</th>
            <th>Product</th>
            <th>Qty</th>
            <th>Unit COGS</th>
            <th>Line COGS</th>
            <th>Subtotal Before</th>
            <th>Subtotal After</th>
            <th>Platform Disc</th>
            <th>Seller Disc</th>
        </tr></thead><tbody>`;
        
        order.lineDetails.forEach(line => {
            html += `<tr>
                <td>${line.skuId}</td>
                <td>${line.sellerSku}</td>
                <td>${line.productName}</td>
                <td>${line.quantity}</td>
                <td>${formatCurrency(line.unitCOGS)}</td>
                <td>${formatCurrency(line.lineCOGS)}</td>
                <td>${formatCurrency(line.subtotalBefore)}</td>
                <td>${formatCurrency(line.subtotalAfter)}</td>
                <td>${formatCurrency(line.platformDiscount)}</td>
                <td>${formatCurrency(line.sellerDiscount)}</td>
            </tr>`;
        });
        
        html += '</tbody></table></div></td>';
        drilldownTr.innerHTML = html;
        
        rowElement.parentNode.insertBefore(drilldownTr, rowElement.nextSibling);
    }

    /**
     * Render free samples table
     */
    renderFreeSamplesTable(orders) {
        const tbody = document.getElementById('free-samples-tbody');
        tbody.innerHTML = '';

        const freeSamples = orders.filter(o => o.freeSample);

        if (freeSamples.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="padding: 2rem;">No free samples found</td></tr>';
            return;
        }

        freeSamples.forEach(order => {
            order.lineDetails.forEach(line => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${order.orderId}</strong></td>
                    <td>${line.productName}</td>
                    <td>${line.quantity}</td>
                    <td>${formatCurrency(line.lineCOGS)}</td>
                    <td>${formatDate(order.createdTime)}</td>
                    <td>${order.orderStatus}</td>
                `;
                tbody.appendChild(tr);
            });
        });
    }

    /**
     * Render charts
     */
    renderCharts(orders) {
        this.renderProfitChart(orders);
        this.renderRevenueChart(orders);
        this.renderShippingChart(orders);
        this.renderVATChart(orders);
    }

    /**
     * Render profit over time chart
     */
    renderProfitChart(orders) {
        const canvas = document.getElementById('profit-chart');
        if (!canvas) return;

        // Destroy existing chart
        if (this.charts.profit) {
            this.charts.profit.destroy();
        }

        // Group by date
        const grouped = this.groupOrdersByDate(orders);
        const labels = Object.keys(grouped).sort();
        
        const profitData = labels.map(date => sumBy(grouped[date], 'profit'));
        const settlementData = labels.map(date => sumBy(grouped[date], 'settlementNet'));

        this.charts.profit = new Chart(canvas, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Profit',
                        data: profitData,
                        borderColor: 'rgb(16, 185, 129)',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4
                    },
                    {
                        label: 'Settlement',
                        data: settlementData,
                        borderColor: 'rgb(59, 130, 246)',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '€' + value.toFixed(0);
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Render revenue breakdown chart
     */
    renderRevenueChart(orders) {
        const canvas = document.getElementById('revenue-chart');
        if (!canvas) return;

        if (this.charts.revenue) {
            this.charts.revenue.destroy();
        }

        const metrics = this.calculateMetrics(orders);

        this.charts.revenue = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: ['Settlement', 'Platform Discounts', 'Seller Discounts', 'Fees'],
                datasets: [{
                    data: [
                        metrics.settlement,
                        metrics.platformDiscounts,
                        metrics.sellerDiscounts,
                        metrics.totalFees
                    ],
                    backgroundColor: [
                        'rgba(16, 185, 129, 0.8)',
                        'rgba(245, 158, 11, 0.8)',
                        'rgba(239, 68, 68, 0.8)',
                        'rgba(107, 114, 128, 0.8)'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    /**
     * Render shipping split chart
     */
    renderShippingChart(orders) {
        const canvas = document.getElementById('shipping-chart');
        if (!canvas) return;

        if (this.charts.shipping) {
            this.charts.shipping.destroy();
        }

        const metrics = this.calculateMetrics(orders);

        this.charts.shipping = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: ['Customer', 'Seller', 'TikTok'],
                datasets: [{
                    label: 'Shipping Cost',
                    data: [
                        metrics.customerShipping,
                        metrics.sellerShipping,
                        metrics.tikTokShipping
                    ],
                    backgroundColor: [
                        'rgba(59, 130, 246, 0.8)',
                        'rgba(245, 158, 11, 0.8)',
                        'rgba(0, 242, 234, 0.8)'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '€' + value.toFixed(0);
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Render VAT chart
     */
    renderVATChart(orders) {
        const canvas = document.getElementById('vat-chart');
        if (!canvas) return;

        if (this.charts.vat) {
            this.charts.vat.destroy();
        }

        const grouped = this.groupOrdersByMonth(orders);
        const labels = Object.keys(grouped).sort();
        
        const vatBaseData = labels.map(month => sumBy(grouped[month], 'vatBase'));
        const vatDueData = labels.map(month => sumBy(grouped[month], 'vatDue'));

        this.charts.vat = new Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'VAT Base',
                        data: vatBaseData,
                        backgroundColor: 'rgba(99, 102, 241, 0.8)'
                    },
                    {
                        label: 'VAT Due',
                        data: vatDueData,
                        backgroundColor: 'rgba(244, 63, 94, 0.8)'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '€' + value.toFixed(0);
                            }
                        }
                    }
                }
            }
        });
    }

    /**// app.js - Main application controller

// Global state
const app = {
    processor: new DataProcessor(),
    renderer: new UIRenderer(),
    uploadedFiles: {
        orders: false,
        affiliate: false,
        cogs: false
    },
    filteredOrders: [],
    allOrders: []
};

// Initialize app on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

/**
 * Initialize application
 */
function initializeApp() {
    setupFileUploads();
    setupEventListeners();
}

/**
 * Setup file upload handlers
 */
function setupFileUploads() {
    document.getElementById('orders-file').addEventListener('change', function() {
        handleFileUpload('orders', this);
    });
    
    document.getElementById('affiliate-file').addEventListener('change', function() {
        handleFileUpload('affiliate', this);
    });
    
    document.getElementById('cogs-file').addEventListener('change', function() {
        handleFileUpload('cogs', this);
    });
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Filter inputs with debounce
    const filterInputs = [
        'date-from', 'date-to', 'date-field', 'filter-status', 
        'filter-country', 'filter-fulfillment', 'filter-sku',
        'filter-free-samples', 'filter-refunded', 'filter-has-affiliate',
        'filter-amount', 'group-by'
    ];

    filterInputs.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            if (element.type === 'checkbox') {
                element.addEventListener('change', debounce(applyFilters, 300));
            } else {
                element.addEventListener('input', debounce(applyFilters, 300));
            }
        }
    });
}

/**
 * Handle file upload
 */
function handleFileUpload(type, input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const text = e.target.result;
        const parsed = parseCSV(text);

        // Store parsed data
        if (type === 'orders') {
            app.processor.ordersData = parsed.data;
            updateUploadStatus('orders', parsed.data.length, 'orders');
        } else if (type === 'affiliate') {
            app.processor.affiliateData = parsed.data;
            updateUploadStatus('affiliate', parsed.data.length, 'records');
        } else if (type === 'cogs') {
            app.processor.cogsData = parsed.data;
            updateUploadStatus('cogs', parsed.data.length, 'SKUs');
        }

        app.uploadedFiles[type] = true;
        checkAllFilesUploaded();
    };

    reader.onerror = function() {
        alert(`Error reading ${type} file. Please try again.`);
    };

    reader.readAsText(file);
}

/**
 * Update upload status display
 */
function updateUploadStatus(type, count, unit) {
    const statusEl = document.getElementById(`${type}-status`);
    const uploadBox = document.getElementById(`${type}-upload`);
    
    statusEl.innerHTML = `<i class="fas fa-check-circle"></i><span>${formatNumber(count)} ${unit} loaded</span>`;
    statusEl.classList.add('loaded');
    uploadBox.classList.add('loaded');
}

/**
 * Check if all files are uploaded
 */
function checkAllFilesUploaded() {
    const allUploaded = app.uploadedFiles.orders && 
                       app.uploadedFiles.affiliate && 
                       app.uploadedFiles.cogs;
    
    document.getElementById('process-btn').disabled = !allUploaded;
}

/**
 * Process all data
 */
function processData() {
    showLoading();

    // Small delay to show loading animation
    setTimeout(() => {
        try {
            // Validate data
            const isValid = app.processor.validate();
            
            if (!isValid) {
                const issues = app.processor.getValidationIssues();
                app.renderer.renderValidation(issues);
                hideLoading();
                alert('Validation errors found. Please check the validation report and fix the issues.');
                return;
            }

            // Process data
            app.allOrders = app.processor.process();
            app.filteredOrders = [...app.allOrders];

            // Show validation results
            const issues = app.processor.getValidationIssues();
            app.renderer.renderValidation(issues);

            // Populate filter dropdowns
            populateFilterDropdowns();

            // Render dashboard
            renderDashboard();

            // Show dashboard
            show('dashboard-container');
            show('settings-panel');

            hideLoading();
        } catch (error) {
            console.error('Error processing data:', error);
            alert('An error occurred while processing the data. Please check the console for details.');
            hideLoading();
        }
    }, 100);
}

/**
 * Populate filter dropdowns
 */
function populateFilterDropdowns() {
    // Status
    const statuses = getUniqueValues(app.allOrders, 'orderStatus');
    populateSelect('filter-status', statuses, 'All Statuses');

    // Country
    const countries = getUniqueValues(app.allOrders, 'country');
    populateSelect('filter-country', countries, 'All Countries');

    // Fulfillment
    const fulfillments = getUniqueValues(app.allOrders, 'fulfillmentType');
    populateSelect('filter-fulfillment', fulfillments, 'All Types');
}

/**
 * Populate select element
 */
function populateSelect(elementId, values, defaultLabel) {
    const select = document.getElementById(elementId);
    select.innerHTML = `<option value="">${defaultLabel}</option>`;
    
    values.forEach(value => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
    });
}

/**
 * Apply filters
 */
function applyFilters() {
    app.filteredOrders = app.allOrders.filter(order => {
        // Date filter
        const dateField = document.getElementById('date-field').value;
        const dateFrom = document.getElementById('date-from').value;
        const dateTo = document.getElementById('date-to').value;
        
        if (dateFrom || dateTo) {
            const orderDate = dateField === 'created' ? order.createdTime : order.paidTime;
            if (!orderDate) return false;
            
            if (dateFrom && orderDate < new Date(dateFrom)) return false;
            if (dateTo && orderDate > new Date(dateTo + 'T23:59:59')) return false;
        }

        // Status filter
        const status = document.getElementById('filter-status').value;
        if (status && order.orderStatus !== status) return false;

        // Country filter
        const country = document.getElementById('filter-country').value;
        if (country && order.country !== country) return false;

        // Fulfillment filter
        const fulfillment = document.getElementById('filter-fulfillment').value;
        if (fulfillment && order.fulfillmentType !== fulfillment) return false;

        // SKU filter
        const sku = document.getElementById('filter-sku').value.toLowerCase();
        if (sku) {
            const hasSku = order.lineDetails.some(line => 
                (line.skuId && line.skuId.toLowerCase().includes(sku)) ||
                (line.sellerSku && line.sellerSku.toLowerCase().includes(sku)) ||
                (line.productName && line.productName.toLowerCase().includes(sku))
            );
            if (!hasSku) return false;
        }

        // Free samples filter
        if (document.getElementById('filter-free-samples').checked && !order.freeSample) return false;

        // Refunded filter
        if (document.getElementById('filter-refunded').checked && order.refundAmount === 0) return false;

        // Has affiliate filter
        if (document.getElementById('filter-has-affiliate').checked && !order.hasAffiliate) return false;

        // Amount filter
        const amount = document.getElementById('filter-amount').value;
        if (amount === 'over20' && order.itemSubtotalAfterDiscount <= 20) return false;
        if (amount === 'under20' && order.itemSubtotalAfterDiscount > 20) return false;

        return true;
    });

    renderDashboard();
}

/**
 * Reset filters
 */
function resetFilters() {
    document.getElementById('date-from').value = '';
    document.getElementById('date-to').value = '';
    document.getElementById('date-field').value = 'created';
    document.getElementById('filter-status').value = '';
    document.getElementById('filter-country').value = '';
    document.getElementById('filter-fulfillment').value = '';
    document.getElementById('filter-sku').value = '';
    document.getElementById('filter-free-samples').checked = false;
    document.getElementById('filter-refunded').checked = false;
    document.getElementById('filter-has-affiliate').checked = false;
    document.getElementById('filter-amount').value = '';
    document.getElementById('group-by').value = '';

    app.filteredOrders = [...app.allOrders];
    renderDashboard();
}

/**
 * Render dashboard
 */
function renderDashboard() {
    app.renderer.renderSummaryCards(app.filteredOrders);
    app.renderer.renderPolicyBox(app.filteredOrders);
    app.renderer.renderOrdersTable(app.filteredOrders);
    app.renderer.renderFreeSamplesTable(app.filteredOrders);
    
    // Only render charts if charts tab is active
    const chartsTab = document.getElementById('charts-tab');
    if (chartsTab && chartsTab.classList.contains('active')) {
        app.renderer.renderCharts(app.filteredOrders);
    }
}

/**
 * Switch tab
 */
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.closest('.tab').classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    // Render charts when charts tab is shown
    if (tabName === 'charts') {
        app.renderer.renderCharts(app.filteredOrders);
    }
}

/**
 * Update VAT rate
 */
function updateVATRate() {
    const newRate = parseFloat(document.getElementById('vat-rate').value) / 100;
    
    if (isNaN(newRate) || newRate < 0 || newRate > 1) {
        alert('Please enter a valid VAT rate between 0 and 100');
        return;
    }

    app.processor.setVATRate(newRate);
    processData();
}

/**
 * Export table view
 */
function exportTableView() {
    const headers = [
        'Order ID', 'Status', 'Settlement Net', 'Profit', 'Margin %', 
        'Items Subtotal', 'Customer Revenue', 'Platform Discounts', 
        'Seller Discounts', 'Fees', 'COGS', 'Refunds', 'VAT Base', 
        'VAT Due', 'Ship Customer', 'Ship Seller', 'Ship TikTok'
    ];
    
    const data = app.filteredOrders.map(order => ({
        'Order ID': order.orderId,
        'Status': order.orderStatus,
        'Settlement Net': order.settlementNet.toFixed(2),
        'Profit': order.profit.toFixed(2),
        'Margin %': (order.marginPct * 100).toFixed(1),
        'Items Subtotal': order.itemSubtotalAfterDiscount.toFixed(2),
        'Customer Revenue': order.customerRevenue.toFixed(2),
        'Platform Discounts': order.platformDiscounts.toFixed(2),
        'Seller Discounts': order.sellerDiscounts.toFixed(2),
        'Fees': order.fees.toFixed(2),
        'COGS': order.totalCOGS.toFixed(2),
        'Refunds': order.refundAmount.toFixed(2),
        'VAT Base': order.vatBase.toFixed(2),
        'VAT Due': order.vatDue.toFixed(2),
        'Ship Customer': order.customerShippingPaid.toFixed(2),
        'Ship Seller': order.sellerShippingCost.toFixed(2),
        'Ship TikTok': order.tikTokShippingSubsidy.toFixed(2)
    }));

    const csv = arrayToCSV(data, headers);
    downloadCSV(csv, `tiktok_orders_${new Date().toISOString().split('T')[0]}.csv`);
}

/**
 * Export summary
 */
function exportSummary() {
    const metrics = app.renderer.calculateMetrics(app.filteredOrders);
    
    const data = [
        { Metric: 'Gross Customer Revenue', Value: metrics.grossRevenue.toFixed(2) },
        { Metric: 'Platform Discounts', Value: metrics.platformDiscounts.toFixed(2) },
        { Metric: 'Seller Discounts', Value: metrics.sellerDiscounts.toFixed(2) },
        { Metric: 'Settlement to Shop', Value: metrics.settlement.toFixed(2) },
        { Metric: 'Total COGS', Value: metrics.totalCOGS.toFixed(2) },
        { Metric: 'Total Fees', Value: metrics.totalFees.toFixed(2) },
        { Metric: 'Profit', Value: metrics.profit.toFixed(2) },
        { Metric: 'Order Count', Value: metrics.orderCount },
        { Metric: 'Units Sold', Value: metrics.units },
        { Metric: 'VAT Base', Value: metrics.vatBase.toFixed(2) },
        { Metric: 'VAT Due', Value: metrics.vatDue.toFixed(2) },
        { Metric: 'Customer Shipping', Value: metrics.customerShipping.toFixed(2) },
        { Metric: 'Seller Shipping', Value: metrics.sellerShipping.toFixed(2) },
        { Metric: 'TikTok Shipping', Value: metrics.tikTokShipping.toFixed(2) },
        { Metric: 'Free Samples Count', Value: metrics.freeSamplesCount },
        { Metric: 'Free Samples COGS', Value: metrics.freeSamplesCOGS.toFixed(2) }
    ];

    const csv = arrayToCSV(data, ['Metric', 'Value']);
    downloadCSV(csv, `tiktok_summary_${new Date().toISOString().split('T')[0]}.csv`);
}

/**
 * Export free samples
 */
function exportFreeSamples() {
    const freeSamples = app.filteredOrders.filter(o => o.freeSample);
    
    const data = [];
    freeSamples.forEach(order => {
        order.lineDetails.forEach(line => {
            data.push({
                'Order ID': order.orderId,
                'Product Name': line.productName,
                'Quantity': line.quantity,
                'COGS Impact': line.lineCOGS.toFixed(2),
                'Created Time': formatDate(order.createdTime),
                'Status': order.orderStatus
            });
        });
    });

    const headers = ['Order ID', 'Product Name', 'Quantity', 'COGS Impact', 'Created Time', 'Status'];
    const csv = arrayToCSV(data, headers);
    downloadCSV(csv, `tiktok_free_samples_${new Date().toISOString().split('T')[0]}.csv`);
}

/**
 * Export VAT report
 */
function exportVATReport() {
    // Group by month
    const monthlyData = {};
    
    app.filteredOrders.forEach(order => {
        const date = order.createdTime || order.paidTime;
        if (!date) return;
        
        const monthKey = date.toISOString().substring(0, 7);
        
        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = {
                vatBase: 0,
                vatDue: 0,
                orderCount: 0
            };
        }
        
        monthlyData[monthKey].vatBase += order.vatBase;
        monthlyData[monthKey].vatDue += order.vatDue;
        monthlyData[monthKey].orderCount++;
    });
    
    const data = Object.keys(monthlyData).sort().map(month => ({
        'Period': month,
        'VAT Base': monthlyData[month].vatBase.toFixed(2),
        'VAT Due': monthlyData[month].vatDue.toFixed(2),
        'Orders Count': monthlyData[month].orderCount
    }));

    const headers = ['Period', 'VAT Base', 'VAT Due', 'Orders Count'];
    const csv = arrayToCSV(data, headers);
    downloadCSV(csv, `tiktok_vat_report_${new Date().toISOString().split('T')[0]}.csv`);
}

/**
 * Export single order row
 */
function exportOrderRow(orderId) {
    const order = app.filteredOrders.find(o => o.orderId === orderId);
    if (!order) return;

    const data = [
        { Field: 'Order ID', Value: order.orderId },
        { Field: 'Status', Value: order.orderStatus },
        { Field: 'Settlement Net', Value: order.settlementNet.toFixed(2) },
        { Field: 'Profit', Value: order.profit.toFixed(2) },
        { Field: 'Margin %', Value: (order.marginPct * 100).toFixed(1) },
        { Field: 'Customer Revenue', Value: order.customerRevenue.toFixed(2) },
        { Field: 'COGS', Value: order.totalCOGS.toFixed(2) },
        { Field: 'Fees', Value: order.fees.toFixed(2) },
        { Field: 'VAT Base', Value: order.vatBase.toFixed(2) },
        { Field: 'VAT Due', Value: order.vatDue.toFixed(2) }
    ];

    const csv = arrayToCSV(data, ['Field', 'Value']);
    downloadCSV(csv, `tiktok_order_${orderId}.csv`);
}
     * Group orders by date
     */
    groupOrdersByDate(orders) {
        const grouped = {};
        orders.forEach(order => {
            const date = order.createdTime || order.paidTime;
            if (!date) return;
            
            const dateKey = formatDateShort(date);
            if (!grouped[dateKey]) {
                grouped[dateKey] = [];
            }
            grouped[dateKey].push(order);
        });
        return grouped;
    }

    /**
     * Group orders by month
     */
    groupOrdersByMonth(orders) {
        const grouped = {};
        orders.forEach(order => {
            const date = order.createdTime || order.paidTime;
            if (!date) return;
            
            const monthKey = date.toISOString().substring(0, 7);
            if (!grouped[monthKey]) {
                grouped[monthKey] = [];
            }
            grouped[monthKey].push(order);
        });
        return grouped;
    }
}