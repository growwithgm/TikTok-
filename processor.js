// processor.js - Data processing and business logic

class DataProcessor {
    constructor() {
        this.ordersData = [];
        this.affiliateData = [];
        this.cogsData = [];
        this.processedOrders = [];
        this.validationIssues = [];
        this.currentVATRate = 0.21;
    }

    /**
     * Set VAT rate
     */
    setVATRate(rate) {
        this.currentVATRate = rate;
    }

    /**
     * Load data from parsed CSVs
     */
    loadData(orders, affiliate, cogs) {
        this.ordersData = orders;
        this.affiliateData = affiliate;
        this.cogsData = cogs;
    }

    /**
     * Validate all data
     */
    validate() {
        this.validationIssues = [];

        // Validate Orders columns
        const ordersRequired = [
            'Order ID', 'Order Status', 'Order Substatus', 'SKU ID',
            'Seller SKU', 'Product Name', 'Quantity', 
            'SKU Subtotal Before Discount', 'SKU Platform Discount', 
            'SKU Seller Discount', 'SKU Subtotal After Discount',
            'Shipping Fee After Discount', 'Original Shipping Fee',
            'Shipping Fee Seller Discount', 'Shipping Fee Platform Discount',
            'Taxes', 'Order Amount', 'Order Refund Amount',
            'Created Time', 'Paid Time', 'Fulfillment Type', 'Country'
        ];

        const ordersValidation = validateColumns(this.ordersData, ordersRequired, 'Orders CSV');
        this.validationIssues.push(...ordersValidation.errors);

        // Validate COGS columns
        const cogsRequired = ['SKU ID', 'Seller SKU', 'Product Name', 'Price'];
        const cogsValidation = validateColumns(this.cogsData, cogsRequired, 'COGS CSV');
        this.validationIssues.push(...cogsValidation.errors);

        // Check for critical errors
        const criticalErrors = this.validationIssues.filter(i => i.type === 'error');
        if (criticalErrors.length > 0) {
            return false;
        }

        return true;
    }

    /**
     * Process all data
     */
    process() {
        this.processedOrders = [];
        
        // Create lookups
        const cogsLookup = this.createCOGSLookup();
        const affiliateLookup = this.createAffiliateLookup();
        
        // Group orders by Order ID
        const orderGroups = this.groupOrdersByID();
        
        // Process each order
        Object.keys(orderGroups).forEach(orderId => {
            const orderLines = orderGroups[orderId];
            const processedOrder = this.processOrder(orderId, orderLines, cogsLookup, affiliateLookup);
            this.processedOrders.push(processedOrder);
        });

        // Generate validation statistics
        this.generateValidationStats(affiliateLookup, orderGroups);

        return this.processedOrders;
    }

    /**
     * Create COGS lookup by SKU ID and Seller SKU
     */
    createCOGSLookup() {
        const lookup = {};
        this.cogsData.forEach(cog => {
            const skuId = cog['SKU ID'];
            const sellerSku = cog['Seller SKU'];
            const price = parseEuropeanCurrency(cog['Price']);
            
            if (skuId) lookup[skuId.toLowerCase()] = price;
            if (sellerSku) lookup[sellerSku.toLowerCase()] = price;
        });
        return lookup;
    }

    /**
     * Create affiliate lookup by Order ID
     */
    createAffiliateLookup() {
        const lookup = {};
        this.affiliateData.forEach(aff => {
            const orderId = aff['Order ID'] || aff['Order/adjustment ID'];
            if (!orderId) return;

            if (!lookup[orderId]) {
                lookup[orderId] = [];
            }

            lookup[orderId].push({
                affiliateCommission: parseEuropeanCurrency(aff['Actual Commission Payment'] || aff['Est. standard commission payment']),
                subAffiliateCommission: 0,
                platformServiceFee: 0,
                platformCommission: 0,
                shopAdsCommission: parseEuropeanCurrency(aff['Actual Shop Ads commission payment'] || aff['Est. Shop Ads commission payment']),
                coFundedCreatorBonus: parseEuropeanCurrency(aff['Actual co-funded creator bonus'] || aff['Est. co-funded creator bonus']),
                platformVoucherDiscounts: 0,
                platformCoFundedVoucherDiscounts: 0,
                tikTokShippingFeeDiscountToCustomer: 0,
                shippingFeeDiscountedByTikTok: 0,
                settlementToShop: 0,
                settlementInclVAT: 0,
                buyerPaidShipping: parseEuropeanCurrency(aff['Actual shipping fee paid by buyer']),
                buyerPaidInclShipping: parseEuropeanCurrency(aff['Actual paid by buyer incl. shipping']),
                refund: parseEuropeanCurrency(aff['Refunds'])
            });
        });
        return lookup;
    }

    /**
     * Group orders by Order ID
     */
    groupOrdersByID() {
        const groups = {};
        this.ordersData.forEach(order => {
            const orderId = order['Order ID'];
            if (!orderId) return;
            
            if (!groups[orderId]) {
                groups[orderId] = [];
            }
            groups[orderId].push(order);
        });
        return groups;
    }

    /**
     * Process a single order
     */
    processOrder(orderId, orderLines, cogsLookup, affiliateLookup) {
        const firstLine = orderLines[0];
        
        // Get affiliate data
        const affiliateLines = affiliateLookup[orderId] || [];
        const aggregatedAffiliate = this.aggregateAffiliate(affiliateLines);

        // Process line items
        const { lineDetails, totals } = this.processLineItems(orderLines, cogsLookup, orderId);

        // Calculate shipping split
        const shipping = this.calculateShippingSplit(
            totals,
            aggregatedAffiliate,
            totals.itemSubtotalAfterDiscount
        );

        // Calculate VAT
        const vat = this.calculateVAT(totals.itemSubtotalAfterDiscount);

        // Calculate financials
        const financials = this.calculateFinancials(
            totals,
            aggregatedAffiliate,
            shipping,
            firstLine
        );

        // Determine flags
        const flags = this.determineFlags(financials, shipping, firstLine);

        return {
            orderId,
            orderStatus: firstLine['Order Status'],
            orderSubstatus: firstLine['Order Substatus'],
            createdTime: parseDate(firstLine['Created Time']),
            paidTime: parseDate(firstLine['Paid Time']),
            rtsTime: parseDate(firstLine['RTS Time']),
            shippedTime: parseDate(firstLine['Shipped Time']),
            deliveredTime: parseDate(firstLine['Delivered Time']),
            country: firstLine['Country'],
            autonomousCommunity: firstLine['Autonomous Community'],
            province: firstLine['Province'],
            city: firstLine['City'],
            fulfillmentType: firstLine['Fulfillment Type'],
            paymentMethod: firstLine['Payment Method'],
            shippingProvider: firstLine['Shipping Provider Name'],
            
            ...totals,
            ...shipping,
            ...vat,
            ...financials,
            ...flags,
            
            hasAffiliate: affiliateLines.length > 0,
            lineDetails,
            quantity: totals.totalQuantity
        };
    }

    /**
     * Aggregate affiliate data
     */
    aggregateAffiliate(affiliateLines) {
        return affiliateLines.reduce((acc, aff) => {
            Object.keys(aff).forEach(key => {
                if (typeof aff[key] === 'number') {
                    acc[key] = (acc[key] || 0) + aff[key];
                }
            });
            return acc;
        }, {});
    }

    /**
     * Process line items
     */
    processLineItems(orderLines, cogsLookup, orderId) {
        let itemSubtotalBeforeDiscount = 0;
        let itemPlatformDiscount = 0;
        let itemSellerDiscount = 0;
        let itemSubtotalAfterDiscount = 0;
        let shippingAfterDiscount = 0;
        let shippingOriginal = 0;
        let shippingSellerDiscount = 0;
        let shippingPlatformDiscount = 0;
        let taxesField = 0;
        let totalCOGS = 0;
        let totalQuantity = 0;

        const lineDetails = [];

        orderLines.forEach(line => {
            const qty = parseInteger(line['Quantity'], 1);
            const skuId = line['SKU ID'];
            const sellerSku = line['Seller SKU'];

            // Find COGS
            let unitCOGS = 0;
            if (skuId && cogsLookup[skuId.toLowerCase()]) {
                unitCOGS = cogsLookup[skuId.toLowerCase()];
            } else if (sellerSku && cogsLookup[sellerSku.toLowerCase()]) {
                unitCOGS = cogsLookup[sellerSku.toLowerCase()];
            } else {
                this.validationIssues.push({
                    type: 'warning',
                    message: `SKU ${skuId || sellerSku} has no COGS data`,
                    orderId: orderId,
                    sku: skuId || sellerSku
                });
            }

            const lineCOGS = unitCOGS * qty;

            // Accumulate totals
            const subtotalBefore = parseEuropeanCurrency(line['SKU Subtotal Before Discount']);
            const subtotalAfter = parseEuropeanCurrency(line['SKU Subtotal After Discount']);
            const platformDisc = parseEuropeanCurrency(line['SKU Platform Discount']);
            const sellerDisc = parseEuropeanCurrency(line['SKU Seller Discount']);

            itemSubtotalBeforeDiscount += subtotalBefore;
            itemPlatformDiscount += platformDisc;
            itemSellerDiscount += sellerDisc;
            itemSubtotalAfterDiscount += subtotalAfter;
            shippingAfterDiscount += parseEuropeanCurrency(line['Shipping Fee After Discount']);
            shippingOriginal += parseEuropeanCurrency(line['Original Shipping Fee']);
            shippingSellerDiscount += parseEuropeanCurrency(line['Shipping Fee Seller Discount']);
            shippingPlatformDiscount += parseEuropeanCurrency(line['Shipping Fee Platform Discount']);
            taxesField += parseEuropeanCurrency(line['Taxes']);
            totalCOGS += lineCOGS;
            totalQuantity += qty;

            lineDetails.push({
                skuId,
                sellerSku,
                productName: line['Product Name'],
                quantity: qty,
                unitCOGS,
                lineCOGS,
                subtotalBefore,
                subtotalAfter,
                platformDiscount: platformDisc,
                sellerDiscount: sellerDisc
            });
        });

        return {
            lineDetails,
            totals: {
                itemSubtotalBeforeDiscount,
                itemPlatformDiscount,
                itemSellerDiscount,
                itemSubtotalAfterDiscount,
                shippingAfterDiscount,
                shippingOriginal,
                shippingSellerDiscount,
                shippingPlatformDiscount,
                taxesField,
                totalCOGS,
                totalQuantity
            }
        };
    }

    /**
     * Calculate shipping split with 20 EUR policy
     */
    calculateShippingSplit(totals, affiliate, itemsSubtotal) {
        const originalShipping = totals.shippingOriginal;
        let customerShippingPaid = affiliate.buyerPaidShipping || totals.shippingAfterDiscount;
        let sellerShippingCost = totals.shippingSellerDiscount;
        let tikTokShippingSubsidy = totals.shippingPlatformDiscount + 
            (affiliate.tikTokShippingFeeDiscountToCustomer || 0) + 
            (affiliate.shippingFeeDiscountedByTikTok || 0);

        let policyOverride = false;

        // Apply 20 EUR shipping policy
        if (itemsSubtotal > 20.00) {
            // Seller pays shipping
            if (totals.shippingAfterDiscount === 0 && originalShipping === 0) {
                sellerShippingCost += 4.95;
                policyOverride = true;
            }
            customerShippingPaid = 0;
        } else {
            // Customer pays shipping
            if (customerShippingPaid === 0 && originalShipping > 0) {
                customerShippingPaid = Math.min(4.95, originalShipping);
                policyOverride = true;
            }
        }

        // Check consistency
        const shippingSum = customerShippingPaid + sellerShippingCost + tikTokShippingSubsidy;
        const shippingMismatch = Math.abs(shippingSum - originalShipping) > 0.02;

        return {
            originalShipping,
            customerShippingPaid,
            sellerShippingCost,
            tikTokShippingSubsidy,
            policyOverride,
            shippingMismatch
        };
    }

    /**
     * Calculate VAT (21% on items only, not shipping)
     */
    calculateVAT(itemsSubtotal) {
        const vatBase = itemsSubtotal;
        const vatDue = roundTo(vatBase * this.currentVATRate, 2);
        
        return {
            vatBase,
            vatDue
        };
    }

    /**
     * Calculate financial metrics
     */
    calculateFinancials(totals, affiliate, shipping, orderLine) {
        const customerRevenue = totals.itemSubtotalAfterDiscount + 
            totals.shippingAfterDiscount + 
            totals.taxesField;

        const platformDiscounts = totals.itemPlatformDiscount + 
            totals.shippingPlatformDiscount + 
            (affiliate.platformVoucherDiscounts || 0) + 
            (affiliate.platformCoFundedVoucherDiscounts || 0) + 
            (affiliate.tikTokShippingFeeDiscountToCustomer || 0) + 
            (affiliate.shippingFeeDiscountedByTikTok || 0);

        const sellerDiscounts = totals.itemSellerDiscount + totals.shippingSellerDiscount;

        const fees = (affiliate.platformServiceFee || 0) + 
            (affiliate.platformCommission || 0) + 
            (affiliate.shopAdsCommission || 0) + 
            (affiliate.subAffiliateCommission || 0) + 
            (affiliate.affiliateCommission || 0);

        const refundAmount = parseEuropeanCurrency(orderLine['Order Refund Amount']);
        
        const settlement = affiliate.settlementToShop || (customerRevenue - fees);
        const settlementNet = settlement - refundAmount;
        const profit = settlementNet - totals.totalCOGS - shipping.sellerShippingCost;
        const marginPct = settlementNet > 0 ? profit / settlementNet : 0;

        return {
            customerRevenue,
            platformDiscounts,
            sellerDiscounts,
            fees,
            refundAmount,
            settlement,
            settlementNet,
            profit,
            marginPct
        };
    }

    /**
     * Determine order flags
     */
    determineFlags(financials, shipping, orderLine) {
        const deliveredTime = parseDate(orderLine['Delivered Time']);
        const deliveredSuccessful = deliveredTime !== null && financials.refundAmount === 0;

        const freeSample = (financials.customerRevenue === 0 && financials.settlement === 0) ||
            (financials.customerRevenue === 0);

        return {
            deliveredSuccessful,
            freeSample
        };
    }

    /**
     * Generate validation statistics
     */
    generateValidationStats(affiliateLookup, orderGroups) {
        const totalOrders = Object.keys(orderGroups).length;
        const matchedOrders = Object.keys(affiliateLookup).length;
        const matchRate = totalOrders > 0 ? (matchedOrders / totalOrders * 100).toFixed(1) : 0;

        this.validationIssues.push({
            type: 'success',
            message: `Orders ↔ Affiliate join: ${matchedOrders} of ${totalOrders} matched (${matchRate}%)`,
            icon: 'fa-check-circle'
        });

        const ordersWithCOGS = this.processedOrders.filter(o => o.totalCOGS > 0).length;
        const cogsMatchRate = this.processedOrders.length > 0 ? 
            (ordersWithCOGS / this.processedOrders.length * 100).toFixed(1) : 0;

        this.validationIssues.push({
            type: cogsMatchRate < 90 ? 'warning' : 'success',
            message: `Orders ↔ COGS join: ${ordersWithCOGS} of ${this.processedOrders.length} matched (${cogsMatchRate}%)`,
            icon: cogsMatchRate < 90 ? 'fa-exclamation-triangle' : 'fa-check-circle'
        });

        const shippingMismatches = this.processedOrders.filter(o => o.shippingMismatch).length;
        if (shippingMismatches > 0) {
            this.validationIssues.push({
                type: 'warning',
                message: `${shippingMismatches} orders have shipping split inconsistencies`,
                icon: 'fa-exclamation-triangle',
                filter: 'shipping-mismatch'
            });
        }

        const missingCOGS = this.validationIssues.filter(i => i.sku).length;
        if (missingCOGS > 0) {
            this.validationIssues.push({
                type: 'warning',
                message: `${missingCOGS} SKUs are missing COGS data`,
                icon: 'fa-exclamation-triangle'
            });
        }
    }

    /**
     * Get processed orders
     */
    getProcessedOrders() {
        return this.processedOrders;
    }

    /**
     * Get validation issues
     */
    getValidationIssues() {
        return this.validationIssues;
    }
}