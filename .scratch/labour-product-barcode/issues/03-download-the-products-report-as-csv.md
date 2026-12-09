Status: ready-for-agent

## Parent

[Labour Product barcode and Products Report CSV](../PRD.md)

## What to build

The Products Report PDF stays as it is: the same columns, the same rows, the same product display order, and the same grouped amounts with no rupee sign. It does not gain a barcode column.

The report page, when it has rows, downloads one CSV of those same rows. There is no download when the report has no rows, and there is no Excel workbook. The file is named so the operator can tell it is the Products Report. It is built in the browser from the rows already loaded for the PDF, and those rows include each Product's barcode.

Columns, in order, are Product Name, Wholesale Quantity, Wholesale Amount, Retail Quantity, Retail Amount, Total Quantity, Total Amount, and Barcode. The rows match the PDF, including Labour, inactive products, and products with no sales. Quantities and the three amounts are plain numbers, so 100000 is not written as 1,00,000, and Excel can sum them. Total quantity and total amount are the same sums the PDF shows. The Barcode cell is the code itself, written so a spreadsheet does not shorten an all-digit code. A row with no code has an empty barcode cell. There is no category column.

A pure function from report rows to CSV text covers the column order, the totals, the plain amounts, an all-digit code kept as the full 8 characters, and an empty barcode cell. The test does not render the PDF, boot HTTP, or open Excel.

## Acceptance criteria

- [ ] The Products Report PDF keeps its current columns, rows, order, and grouped amounts, and does not show a barcode
- [ ] When the report has rows, the page downloads one CSV named as the Products Report, and downloads nothing when it has no rows
- [ ] The file is a CSV, not an Excel workbook
- [ ] The CSV lists the same rows as the PDF, in product display order, including Labour, inactive products, and products with no sales
- [ ] The columns are Product Name, Wholesale Quantity, Wholesale Amount, Retail Quantity, Retail Amount, Total Quantity, Total Amount, and Barcode, in that order
- [ ] Quantities and the three amounts are plain numbers, and the totals match the sums the PDF shows
- [ ] The Barcode cell is the code as text, an all-digit code stays 8 characters, and a row with no code has an empty cell
- [ ] There is no category column
- [ ] The CSV builder tests pass without rendering the PDF or opening Excel

## Blocked by

None - can start immediately
