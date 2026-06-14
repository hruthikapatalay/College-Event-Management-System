import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../config';

export interface CertificateData {
  certificateNumber: string;
  studentName: string;
  eventTitle: string;
  eventDate: Date;
  department: string;
}

class CertificatePdfService {
  private ensureUploadDir() {
    const dir = path.join(process.cwd(), config.upload.uploadDir, 'certificates');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  async generatePdf(data: CertificateData): Promise<string> {
    const dir = this.ensureUploadDir();
    const filename = `${uuidv4()}.pdf`;
    const filepath = path.join(dir, filename);

    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({ layout: 'landscape', size: 'A4' });
        const stream = fs.createWriteStream(filepath);
        doc.pipe(stream);

        doc.rect(0, 0, doc.page.width, doc.page.height).fill('#f8fafc');
        doc.fillColor('#1e293b');

        doc.fontSize(28).text(config.branding.collegeName, 50, 50, { align: 'center' });
        doc.moveDown();
        doc.fontSize(36).fillColor('#2563eb').text('Certificate of Participation', { align: 'center' });
        doc.moveDown(2);

        doc.fontSize(16).fillColor('#64748b').text('This is to certify that', { align: 'center' });
        doc.moveDown();
        doc.fontSize(28).fillColor('#1e293b').text(data.studentName, { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).fillColor('#64748b').text(`Department: ${data.department}`, { align: 'center' });
        doc.moveDown();
        doc.fontSize(16).text('has successfully participated in', { align: 'center' });
        doc.moveDown();
        doc.fontSize(24).fillColor('#2563eb').text(data.eventTitle, { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).fillColor('#64748b').text(
          `held on ${data.eventDate.toLocaleDateString()}`,
          { align: 'center' }
        );
        doc.moveDown(2);
        doc.fontSize(12).text(`Certificate No: ${data.certificateNumber}`, 50, doc.page.height - 100);
        doc.text(`Issue Date: ${new Date().toLocaleDateString()}`, 50, doc.page.height - 80);

        const qrBuffer = await QRCode.toBuffer(
          JSON.stringify({ cert: data.certificateNumber, verify: true })
        );
        doc.image(qrBuffer, doc.page.width - 120, doc.page.height - 120, { width: 80 });

        doc.end();
        stream.on('finish', () => resolve(`/uploads/certificates/${filename}`));
        stream.on('error', reject);
      } catch (err) {
        reject(err);
      }
    });
  }
}

export const certificateService = new CertificatePdfService();
