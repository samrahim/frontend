import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function printInvoice(invoices: any[]) {
  if (!invoices || invoices.length === 0) return;

  const ref = invoices[0];
  const doc = new jsPDF();

  doc.setFontSize(20);
  doc.text("Noor Quran School", 14, 18);
  doc.setFontSize(11);
  doc.text("Payment Receipt", 160, 18);

  doc.setFontSize(10);
  doc.text(`Student: ${ref.studentName || "N/A"}`, 14, 32);
  doc.text(`Cashier: ${ref.cashierName || "N/A"}`, 14, 39);
  doc.text(`Payment Date: ${ref.paidDate || "N/A"}`, 14, 46);
  doc.text(`Status: ${ref.status || "PAID"}`, 120, 32);

  let total = 0;
  const body = invoices.map((inv) => {
    const due = parseFloat(inv.amountDue?.toString() || "0");
    const paid = parseFloat(inv.amountPaid?.toString() || "0");
    total += paid;
    return [
      `Group: ${inv.group || "N/A"} (Invoice ref: ${inv.id || "N/A"})`,
      due.toFixed(2),
      paid.toFixed(2),
    ];
  });
  body.push(["TOTAL PAID AMOUNT", "", total.toFixed(2)]);

  autoTable(doc, {
    startY: 55,
    head: [["Description / Group", "Amount Due", "Amount Paid"]],
    body,
    theme: "striped",
    headStyles: { fillColor: [41, 128, 185] },
    didParseCell: (data) => {
      if (data.row.index === body.length - 1) {
        data.cell.styles.fontStyle = "bold";
      }
    },
  });

  const electron = (window as any).electron;
  if (electron) {
    // Desktop app: print via the main process
    electron.invoke("print-pdf", doc.output("datauristring"));
    return;
  }

  // Web: original iframe printing
  const url = URL.createObjectURL(doc.output("blob"));
  const iframe = document.createElement("iframe");
  iframe.style.display = "none";
  iframe.src = url;
  document.body.appendChild(iframe);
  iframe.onload = () => {
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
        URL.revokeObjectURL(url);
      }, 1000);
    }, 200);
  };
}

export function printWithDraw() {}
