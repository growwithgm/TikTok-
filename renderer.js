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

    /**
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