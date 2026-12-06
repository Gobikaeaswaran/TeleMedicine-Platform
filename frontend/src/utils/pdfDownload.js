import api from '../services/api.js';

const escapePdfText = (value) =>
  String(value ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

/**
 * Generates a valid single-page PDF-1.4 Blob without external dependencies.
 */
export const createSimplePdfBlob = (lines) => {
  const safeLines = lines.map((line) => escapePdfText(line));
  const contentOps = ['BT', '/F1 16 Tf', '50 750 Td'];

  safeLines.forEach((line, idx) => {
    if (idx === 0) {
      contentOps.push(`(${line}) Tj`);
      contentOps.push('/F1 11 Tf');
      contentOps.push('0 -28 Td');
    } else {
      contentOps.push(`(${line}) Tj`);
      contentOps.push('0 -20 Td');
    }
  });
  contentOps.push('ET');

  const streamBody = contentOps.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;

  const header = '%PDF-1.4\n';
  chunks.push(header);
  offset += encoder.encode(header).length;

  const offsets = [0];
  for (const obj of objects) {
    offsets.push(offset);
    chunks.push(obj);
    offset += encoder.encode(obj).length;
  }

  const xrefOffset = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  const trailer =
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF\n`;

  chunks.push(xref, trailer);
  return new Blob(chunks, { type: 'application/pdf' });
};

export const triggerBlobDownload = (blob, filename) => {
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
};

export const downloadPrescriptionPdf = async (rx, patientInfo = {}) => {
  const rxId = rx.id || 'RX-DEMO';
  const filename = `Prescription_${String(rxId).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

  if (rx.pdf_url) {
    try {
      const response = await api.get(rx.pdf_url.replace(/^\/api\/v1/, ''), {
        responseType: 'blob',
      });
      triggerBlobDownload(new Blob([response.data], { type: 'application/pdf' }), filename);
      return;
    } catch {
      // Fall through to client-side PDF generation
    }
  }

  const lines = [
    'TeleMedCare - Official Clinical Prescription',
    `Prescription ID: ${rxId}`,
    `Patient: ${patientInfo.name || 'Patient'} (${patientInfo.id || 'Verified'})`,
    `Prescribed By: ${rx.doctor || 'Verified Clinician'}`,
    `Date: ${rx.date || new Date().toISOString().slice(0, 10)}`,
    '------------------------------------------------------------',
    `Medication: ${rx.drug || rx.diagnosis || 'Prescribed Medication'}`,
    `Dosage & Frequency: ${rx.dosage || 'As directed'}`,
    `Duration: ${rx.duration || 'As directed'}`,
    `Status: ${rx.status || 'Active'}`,
    ...(rx.advice ? [`Advice: ${rx.advice}`] : []),
    '------------------------------------------------------------',
    'Digitally signed via TeleMedCare Telemedicine Platform',
  ];

  const pdfBlob = createSimplePdfBlob(lines);
  triggerBlobDownload(pdfBlob, filename);
};

export const downloadPaymentReceiptPdf = (receipt = {}) => {
  const rcptNo = receipt.receiptId || `RCPT-${Date.now()}`;
  const filename = `Payment_Receipt_${String(rcptNo).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

  const lines = [
    'TeleMedCare - Official Consultation Payment Receipt',
    `Receipt Number: ${rcptNo}`,
    `Transaction ID: ${receipt.transactionId || 'TXN-DEMO'}`,
    `Payment Status: ${receipt.status || 'PAID'}`,
    `Payment Date & Time: ${receipt.paidAt || new Date().toLocaleString()}`,
    '------------------------------------------------------------',
    `Patient Name: ${receipt.patientName || 'Patient'} (${receipt.patientId || 'Verified'})`,
    `Doctor: ${receipt.doctorName || 'Specialist'}`,
    `Speciality: ${receipt.speciality || 'Consultation'}`,
    `Consultation Mode: ${receipt.consultMode || 'Video'}`,
    `Appointment Date & Slot: ${receipt.appointmentDate || ''} | ${receipt.slotLabel || ''}`,
    '------------------------------------------------------------',
    `Payment Method: ${receipt.methodLabel || 'UPI / QR Code'}`,
    ...(receipt.methodDetail ? [`Payment Reference: ${receipt.methodDetail}`] : []),
    `Consultation Fee: INR ${receipt.amount ?? 0}.00`,
    'Platform & Gateway Fee: INR 0.00 (Included)',
    `Total Amount Paid: INR ${receipt.amount ?? 0}.00`,
    '------------------------------------------------------------',
    'Thank you for choosing TeleMedCare. This is a computer-generated receipt.',
  ];

  const pdfBlob = createSimplePdfBlob(lines);
  triggerBlobDownload(pdfBlob, filename);
};

const base64ToUint8Array = (base64) => {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const loadImageToJpegBytes = (src, maxWidth = 1100) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      const base64 = dataUrl.split(',')[1] || '';
      resolve({ bytes: base64ToUint8Array(base64), width: w, height: h });
    };
    img.onerror = () => reject(new Error('Could not decode image for PDF export'));
    img.src = src;
  });

/**
 * Generates a real A4 PDF-1.4 Blob embedding one or more JPEG photocopy images + header metadata.
 */
export const createPhotocopyPdfBlob = async ({ title, lines = [], images = [] }) => {
  const encoder = new TextEncoder();
  const decodedImages = [];
  for (const src of images.filter(Boolean)) {
    try {
      const imgData = await loadImageToJpegBytes(src);
      decodedImages.push(imgData);
    } catch {
      // Skip unreadable non-image source
    }
  }

  if (decodedImages.length === 0) {
    return createSimplePdfBlob([title, ...lines]);
  }

  // Build content stream (A4: 595 x 842 pt)
  const ops = ['BT', '/F1 15 Tf', '45 795 Td', `(${escapePdfText(title)}) Tj`, '/F1 10 Tf', '0 -22 Td'];
  for (const line of lines) {
    ops.push(`(${escapePdfText(line)}) Tj`);
    ops.push('0 -15 Td');
  }
  ops.push('ET');

  let cursorY = 795 - 22 - lines.length * 15 - 18;
  const maxBoxWidth = 505; // 595 - 2*45
  const maxBoxHeight = decodedImages.length > 1 ? 260 : 520;

  const xObjectRefs = [];
  decodedImages.forEach((img, idx) => {
    const objName = `/Im${idx + 1}`;
    xObjectRefs.push({ objName, objNum: 6 + idx, img });

    const ratio = Math.min(maxBoxWidth / img.width, maxBoxHeight / img.height, 1);
    const drawW = Math.round(img.width * ratio);
    const drawH = Math.round(img.height * ratio);
    const drawX = Math.round((595 - drawW) / 2);
    const drawY = Math.max(40, cursorY - drawH);

    // Light border around photocopy
    ops.push('0.85 0.88 0.91 RG 1 w');
    ops.push(`${drawX - 4} ${drawY - 4} ${drawW + 8} ${drawH + 8} re S`);
    ops.push(`q ${drawW} 0 0 ${drawH} ${drawX} ${drawY} cm ${objName} Do Q`);

    cursorY = drawY - 24;
  });

  const streamStr = ops.join('\n');
  const streamBytes = encoder.encode(streamStr);

  const xObjectDict = xObjectRefs.map((r) => `${r.objName} ${r.objNum} 0 R`).join(' ');
  const totalObjects = 5 + xObjectRefs.length;

  const parts = [];
  const offsets = [0];
  let byteOffset = 0;

  const pushBytes = (u8) => {
    parts.push(u8);
    byteOffset += u8.length;
  };
  const pushText = (str) => pushBytes(encoder.encode(str));

  pushText('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const writeObj = (num, bodyStr, binaryStream = null) => {
    offsets[num] = byteOffset;
    pushText(`${num} 0 obj\n${bodyStr}`);
    if (binaryStream) {
      pushBytes(binaryStream);
      pushText('\nendstream\nendobj\n');
    } else {
      pushText('\nendobj\n');
    }
  };

  writeObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  writeObj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  writeObj(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> /XObject << ${xObjectDict} >> >> >>`
  );
  writeObj(4, `<< /Length ${streamBytes.length} >>\nstream\n`, streamBytes);
  writeObj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

  for (const ref of xObjectRefs) {
    const { width, height, bytes } = ref.img;
    writeObj(
      ref.objNum,
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`,
      bytes
    );
  }

  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= totalObjects; i += 1) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer =
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF\n`;
  pushText(xref + trailer);

  return new Blob(parts, { type: 'application/pdf' });
};

export const downloadAadhaarPdf = async (aadhaarDoc, patientInfo = {}) => {
  if (!aadhaarDoc) return;
  const safeName = (patientInfo.name || aadhaarDoc.holder_name || 'Patient').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Aadhaar_Photocopy_${safeName}.pdf`;

  // If the user directly uploaded a PDF, download that PDF directly
  if (aadhaarDoc.mime_type === 'application/pdf' && aadhaarDoc.file_data_url?.startsWith('data:application/pdf')) {
    const base64 = aadhaarDoc.file_data_url.split(',')[1];
    if (base64) {
      triggerBlobDownload(new Blob([base64ToUint8Array(base64)], { type: 'application/pdf' }), filename);
      return;
    }
  }

  // Otherwise, generate a valid A4 PDF embedding the uploaded Aadhaar image(s) / details
  const images = [aadhaarDoc.file_data_url, aadhaarDoc.back_file_data_url].filter(
    (url) => typeof url === 'string' && url.startsWith('data:image/')
  );

  const lines = [
    `Cardholder Name: ${aadhaarDoc.holder_name || patientInfo.name || 'Patient'}`,
    `Patient ID: ${patientInfo.id || 'Verified'}`,
    `Aadhaar Number: ${aadhaarDoc.aadhaar_masked || 'XXXX XXXX XXXX'}`,
    `Uploaded File: ${aadhaarDoc.original_filename || 'Aadhaar Photocopy'}`,
    `Generated On: ${new Date().toLocaleDateString()}`,
    '----------------------------------------------------------------------',
  ];

  const pdfBlob = await createPhotocopyPdfBlob({
    title: 'TeleMedCare - Patient Aadhaar Card Photocopy (PDF)',
    lines,
    images,
  });
  triggerBlobDownload(pdfBlob, filename);
};
