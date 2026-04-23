/**
 * Document Export Utilities
 * Export proposals to PDF and Word (DOCX) formats with professional styling
 */

import jsPDF from 'jspdf';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';

export interface ExportOptions {
  filename?: string;
  includeHeader?: boolean;
  includeFooter?: boolean;
  metadata?: {
    author?: string;
    company?: string;
    email?: string;
    phone?: string;
  };
}

/**
 * Export to PDF using jsPDF
 */
export async function exportToPDF(
  content: string,
  title: string,
  options: ExportOptions = {}
): Promise<Blob> {
  const {
    filename = 'proposal.pdf',
    includeHeader = true,
    includeFooter = true,
    metadata = {},
  } = options;
  
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  
  // Page dimensions
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2);
  
  let yPosition = margin;
  
  // Header
  if (includeHeader) {
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(title, margin, yPosition);
    yPosition += 15;
    
    // Metadata (author, company, etc.)
    if (metadata.author || metadata.company) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      
      if (metadata.author) {
        doc.text(metadata.author, margin, yPosition);
        yPosition += 5;
      }
      if (metadata.company) {
        doc.text(metadata.company, margin, yPosition);
        yPosition += 5;
      }
      if (metadata.email) {
        doc.text(metadata.email, margin, yPosition);
        yPosition += 5;
      }
      if (metadata.phone) {
        doc.text(metadata.phone, margin, yPosition);
        yPosition += 5;
      }
      
      yPosition += 5;
    }
    
    // Divider line
    doc.setLineWidth(0.5);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;
  }
  
  // Content
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  
  // Split content into paragraphs
  const paragraphs = content.split('\n\n');
  
  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) continue;
    
    // Check if it's a heading (starts with # or is all caps short text)
    const isHeading = paragraph.startsWith('#') || 
                     (paragraph.length < 50 && paragraph === paragraph.toUpperCase());
    
    if (isHeading) {
      // Check for page break needed
      if (yPosition > pageHeight - margin - 20) {
        doc.addPage();
        yPosition = margin;
      }
      
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      const headingText = paragraph.replace(/^#+\s*/, ''); // Remove markdown #
      doc.text(headingText, margin, yPosition);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      yPosition += 10;
    } else {
      // Regular paragraph
      const lines = doc.splitTextToSize(paragraph, contentWidth);
      
      for (const line of lines) {
        // Check for page break
        if (yPosition > pageHeight - margin - 10) {
          doc.addPage();
          yPosition = margin;
        }
        
        doc.text(line, margin, yPosition);
        yPosition += 7;
      }
      
      yPosition += 3; // Paragraph spacing
    }
  }
  
  // Footer on all pages
  if (includeFooter) {
    const totalPages = doc.internal.pages.length - 1; // First page is blank
    
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(128, 128, 128);
      
      const footerText = `Page ${i} of ${totalPages}`;
      const footerWidth = doc.getTextWidth(footerText);
      doc.text(footerText, (pageWidth - footerWidth) / 2, pageHeight - 10);
      
      doc.setTextColor(0, 0, 0); // Reset color
    }
  }
  
  // Return as Blob
  return doc.output('blob');
}

/**
 * Download PDF directly
 */
export async function downloadPDF(
  content: string,
  title: string,
  options: ExportOptions = {}
): Promise<void> {
  const filename = options.filename || 'proposal.pdf';
  const blob = await exportToPDF(content, title, options);
  
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export to Word (DOCX) using docx library
 */
export async function exportToDocx(
  content: string,
  title: string,
  options: ExportOptions = {}
): Promise<Blob> {
  const {
    includeHeader = true,
    metadata = {},
  } = options;
  
  const paragraphs: Paragraph[] = [];
  
  // Title
  if (includeHeader) {
    paragraphs.push(
      new Paragraph({
        text: title,
        heading: HeadingLevel.HEADING_1,
        spacing: {
          after: 200,
        },
      })
    );
    
    // Metadata
    if (metadata.author || metadata.company) {
      const metadataRuns: TextRun[] = [];
      
      if (metadata.author) {
        metadataRuns.push(new TextRun({ text: metadata.author, break: 1 }));
      }
      if (metadata.company) {
        metadataRuns.push(new TextRun({ text: metadata.company, break: 1 }));
      }
      if (metadata.email) {
        metadataRuns.push(new TextRun({ text: metadata.email, break: 1 }));
      }
      if (metadata.phone) {
        metadataRuns.push(new TextRun({ text: metadata.phone, break: 1 }));
      }
      
      paragraphs.push(
        new Paragraph({
          children: metadataRuns,
          spacing: {
            after: 300,
          },
        })
      );
    }
  }
  
  // Content
  const contentParagraphs = content.split('\n\n');
  
  for (const para of contentParagraphs) {
    if (!para.trim()) continue;
    
    // Check if it's a heading
    const isHeading = para.startsWith('#') || 
                     (para.length < 50 && para === para.toUpperCase());
    
    if (isHeading) {
      const headingText = para.replace(/^#+\s*/, '');
      paragraphs.push(
        new Paragraph({
          text: headingText,
          heading: HeadingLevel.HEADING_2,
          spacing: {
            before: 200,
            after: 100,
          },
        })
      );
    } else {
      // Regular paragraph
      paragraphs.push(
        new Paragraph({
          text: para,
          spacing: {
            after: 150,
          },
        })
      );
    }
  }
  
  // Create document
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: paragraphs,
      },
    ],
  });
  
  // Generate blob
  const blob = await Packer.toBlob(doc);
  return blob;
}

/**
 * Download Word document directly
 */
export async function downloadDocx(
  content: string,
  title: string,
  options: ExportOptions = {}
): Promise<void> {
  const filename = options.filename || 'proposal.docx';
  const blob = await exportToDocx(content, title, options);
  
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export to Markdown file
 */
export function exportToMarkdown(
  content: string,
  title: string,
  options: ExportOptions = {}
): void {
  const filename = options.filename || 'proposal.md';
  const { metadata = {} } = options;
  
  let markdown = `# ${title}\n\n`;
  
  // Add metadata as front matter
  if (metadata.author || metadata.company) {
    markdown += '---\n';
    if (metadata.author) markdown += `author: ${metadata.author}\n`;
    if (metadata.company) markdown += `company: ${metadata.company}\n`;
    if (metadata.email) markdown += `email: ${metadata.email}\n`;
    if (metadata.phone) markdown += `phone: ${metadata.phone}\n`;
    markdown += '---\n\n';
  }
  
  markdown += content;
  
  const blob = new Blob([markdown], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export to plain text
 */
export function exportToText(
  content: string,
  title: string,
  options: ExportOptions = {}
): void {
  const filename = options.filename || 'proposal.txt';
  const { metadata = {} } = options;
  
  let text = `${title}\n${'='.repeat(title.length)}\n\n`;
  
  if (metadata.author) text += `Author: ${metadata.author}\n`;
  if (metadata.company) text += `Company: ${metadata.company}\n`;
  if (metadata.email) text += `Email: ${metadata.email}\n`;
  if (metadata.phone) text += `Phone: ${metadata.phone}\n`;
  if (metadata.author || metadata.company) text += '\n';
  
  text += content;
  
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Universal export function - auto-detects format from filename
 */
export async function exportDocument(
  content: string,
  title: string,
  format: 'pdf' | 'docx' | 'md' | 'txt',
  options: ExportOptions = {}
): Promise<void> {
  switch (format) {
    case 'pdf':
      await downloadPDF(content, title, options);
      break;
    case 'docx':
      await downloadDocx(content, title, options);
      break;
    case 'md':
      exportToMarkdown(content, title, options);
      break;
    case 'txt':
      exportToText(content, title, options);
      break;
    default:
      throw new Error(`Unsupported format: ${format}`);
  }
}
