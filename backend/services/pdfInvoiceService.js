
const PDFDocument = require("pdfkit");

const generateInvoicePDF = (invoice, business) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margin: 50,
                bufferPages: true
            });

            const chunks = [];

            doc.on("data", (chunk) => chunks.push(chunk));

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", reject);

            const formatCurrency = (amount) =>
                `Rs. ${Number(amount || 0).toFixed(2)}`;

            const pageWidth = doc.page.width;
            const left = 50;
            const right = pageWidth - 50;

            // Header
            doc
                .fontSize(25)
                .fillColor("#344536")
                .font("Helvetica-Bold")
                .text("BIZFLOW", left, 45);

            doc
                .fontSize(10)
                .fillColor("#777777")
                .font("Helvetica")
                .text("BUSINESS INVOICE", left, 76);

            doc
                .fontSize(20)
                .fillColor("#344536")
                .font("Helvetica-Bold")
                .text("INVOICE", 370, 48, {
                    width: 175,
                    align: "right"
                });

            doc
                .moveTo(left, 105)
                .lineTo(right, 105)
                .strokeColor("#b69a63")
                .lineWidth(2)
                .stroke();

            // Business details
            let y = 125;

            doc
                .fontSize(12)
                .fillColor("#344536")
                .font("Helvetica-Bold")
                .text(business.name || "Business", left, y);

            doc
                .fontSize(9)
                .fillColor("#555555")
                .font("Helvetica")
                .text(business.email || "", left, y + 20)
                .text(business.phone || "", left, y + 34)
                .text(business.address || "", left, y + 48, {
                    width: 230
                });

            // Invoice details
            doc
                .fontSize(10)
                .fillColor("#333333")
                .font("Helvetica-Bold")
                .text("Invoice Number:", 340, y);

            doc
                .font("Helvetica")
                .text(invoice.invoiceNumber, 435, y);

            doc
                .font("Helvetica-Bold")
                .text("Invoice Date:", 340, y + 20);

            doc
                .font("Helvetica")
                .text(
                    new Date(invoice.invoiceDate).toLocaleDateString("en-GB"),
                    435,
                    y + 20
                );

            doc
                .font("Helvetica-Bold")
                .text("Status:", 340, y + 40);

            doc
                .font("Helvetica")
                .text(
                    String(invoice.status).toUpperCase(),
                    435,
                    y + 40
                );

            // Customer details
            y = 220;

            doc
                .fontSize(11)
                .fillColor("#344536")
                .font("Helvetica-Bold")
                .text("BILL TO", left, y);

            doc
                .fontSize(10)
                .fillColor("#333333")
                .font("Helvetica-Bold")
                .text(invoice.customerName || "Customer", left, y + 22);

            doc
                .font("Helvetica")
                .text(invoice.customerEmail || "", left, y + 38)
                .text(invoice.customerPhone || "", left, y + 52)
                .text(invoice.billingAddress || "", left, y + 66, {
                    width: 250
                });

            // Items table
            y = 325;

            const columns = {
                item: left,
                quantity: 310,
                price: 375,
                total: 465
            };

            doc
                .rect(left, y, right - left, 28)
                .fill("#344536");

            doc
                .fontSize(9)
                .fillColor("#FFFFFF")
                .font("Helvetica-Bold")
                .text("ITEM", columns.item + 8, y + 9)
                .text("QTY", columns.quantity, y + 9)
                .text("UNIT PRICE", columns.price, y + 9)
                .text("TOTAL", columns.total, y + 9);

            y += 28;

            invoice.items.forEach((item, index) => {
                const rowHeight = 32;

                if (index % 2 === 0) {
                    doc
                        .rect(left, y, right - left, rowHeight)
                        .fill("#f5f4ef");
                }

                doc
                    .fillColor("#333333")
                    .font("Helvetica")
                    .fontSize(9)
                    .text(item.productName, columns.item + 8, y + 10, {
                        width: 225,
                        ellipsis: true
                    })
                    .text(String(item.quantity), columns.quantity, y + 10)
                    .text(
                        formatCurrency(item.unitPrice),
                        columns.price,
                        y + 10
                    )
                    .text(
                        formatCurrency(item.subtotal),
                        columns.total,
                        y + 10
                    );

                y += rowHeight;

                if (y > 650) {
                    doc.addPage();
                    y = 60;
                }
            });

            // Financial summary
            y += 25;

            const summaryX = 340;

            const addSummaryRow = (label, amount, bold = false) => {
                if (y > 720) {
                    doc.addPage();
                    y = 60;
                }

                doc
                    .fontSize(10)
                    .fillColor("#333333")
                    .font(bold ? "Helvetica-Bold" : "Helvetica")
                    .text(label, summaryX, y);

                doc
                    .text(formatCurrency(amount), 440, y, {
                        width: 105,
                        align: "right"
                    });

                y += 22;
            };

            addSummaryRow("Subtotal", invoice.subtotal);
            addSummaryRow("Discount", invoice.discountAmount);
            addSummaryRow("Tax", invoice.taxAmount);
            addSummaryRow("Delivery Fee", invoice.deliveryFee);

            doc
                .moveTo(summaryX, y)
                .lineTo(right, y)
                .strokeColor("#b69a63")
                .stroke();

            y += 12;

            addSummaryRow("Grand Total", invoice.totalAmount, true);
            addSummaryRow("Amount Paid", invoice.amountPaid);
            addSummaryRow("Balance Due", invoice.balanceDue, true);

            // Payment information
            y += 20;

            if (y > 710) {
                doc.addPage();
                y = 60;
            }

            doc
                .fontSize(10)
                .fillColor("#344536")
                .font("Helvetica-Bold")
                .text("PAYMENT INFORMATION", left, y);

            doc
                .fontSize(9)
                .fillColor("#555555")
                .font("Helvetica")
                .text(
                    `Invoice Status: ${String(invoice.status).toUpperCase()}`,
                    left,
                    y + 20
                )
                .text(
                    `Due Date: ${
                        invoice.dueDate
                            ? new Date(invoice.dueDate).toLocaleDateString("en-GB")
                            : "Not specified"
                    }`,
                    left,
                    y + 35
                );

            // Footer
            doc
                .fontSize(9)
                .fillColor("#777777")
                .text(
                    "Thank you for your business!",
                    left,
                    doc.page.height - 65,
                    {
                        width: right - left,
                        align: "center"
                    }
                );

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};

module.exports = generateInvoicePDF;
