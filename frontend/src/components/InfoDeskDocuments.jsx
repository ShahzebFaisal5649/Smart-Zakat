import React from 'react';
import { Download, FileText, Archive } from 'lucide-react';

const InfoDeskDocuments = () => {
  const documents = [
    {
      id: 1,
      name: 'Zakat Eligibility Guide',
      description: 'Complete guide on Zakat eligibility, calculations, and conditions',
      size: '1.2 MB',
      type: 'PDF',
      icon: '📋',
      url: '/documents/zakat-eligibility-guide.pdf',
      color: '#0b7c6d'
    },
    {
      id: 2,
      name: 'Application Form - Education',
      description: 'Application form for education assistance programs',
      size: '850 KB',
      type: 'PDF',
      icon: '📝',
      url: '/documents/application-form-education.pdf',
      color: '#06b6d4'
    },
    {
      id: 3,
      name: 'Donation Tax Receipt Info',
      description: 'Information about donation tax receipts and documentation',
      size: '450 KB',
      type: 'PDF',
      icon: '🧾',
      url: '/documents/donation-tax-receipt.pdf',
      color: '#8b5cf6'
    },
    {
      id: 4,
      name: 'NGO Partnership Guidelines',
      description: 'Guidelines for NGO registration and partnership with ZakatFlow',
      size: '2.1 MB',
      type: 'PDF',
      icon: '🤝',
      url: '/documents/ngo-guidelines.pdf',
      color: '#f59e0b'
    }
  ];

  const handleDownload = (url, name) => {
    // Create a temporary link and trigger download
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          📚 Resource Documents
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          Download comprehensive guides and forms to understand ZakatFlow processes
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {documents.map(doc => (
          <div
            key={doc.id}
            style={{
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-light)',
              borderRadius: 'var(--radius-xl)',
              padding: '1.5rem',
              transition: 'all var(--transition-base)',
              cursor: 'pointer',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = doc.color;
              e.currentTarget.style.boxShadow = `0 8px 24px rgba(11, 124, 109, 0.12)`;
              e.currentTarget.style.transform = 'translateY(-4px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-light)';
              e.currentTarget.style.boxShadow = 'none';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            {/* Accent bar */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', backgroundColor: doc.color }} />

            {/* Document icon and title */}
            <div style={{ paddingTop: '0.5rem', marginBottom: '1rem' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>{doc.icon}</div>
              <h4 style={{ marginBottom: '0.5rem', fontSize: '1.1rem' }}>{doc.name}</h4>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                {doc.description}
              </p>
            </div>

            {/* File info and download */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-light)'
            }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.5px' }}>
                  {doc.type}
                </p>
                <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
                  {doc.size}
                </p>
              </div>
              <button
                onClick={() => handleDownload(doc.url, doc.name)}
                style={{
                  background: 'linear-gradient(135deg, ' + doc.color + ' 0%, ' + doc.color + 'dd 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 'var(--radius-lg)',
                  padding: '0.75rem 1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  transition: 'all var(--transition-base)',
                  boxShadow: `0 4px 12px ${doc.color}40`
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = `0 8px 24px ${doc.color}60`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = `0 4px 12px ${doc.color}40`;
                }}
              >
                <Download size={16} />
                Download
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InfoDeskDocuments;
