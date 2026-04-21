import React, { useState } from 'react';
import { Upload, X, CheckCircle, AlertCircle } from 'lucide-react';

const DocumentUpload = ({ onFilesChange, maxFiles = 3, acceptedFormats = '.pdf,.doc,.docx,.jpg,.jpeg,.png', title = "Upload Supporting Documents" }) => {
  const [files, setFiles] = useState([]);
  const [fileName, setFileName] = useState('');

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const newFiles = Array.from(e.dataTransfer.files);
    handleFiles(newFiles);
  };

  const handleClick = (e) => {
    e.preventDefault();
    document.getElementById('file-input').click();
  };

  const handleInputChange = (e) => {
    handleFiles(Array.from(e.target.files));
  };

  const handleFiles = (newFiles) => {
    if (files.length + newFiles.length > maxFiles) {
      alert(`Maximum ${maxFiles} files allowed`);
      return;
    }
    const validFiles = newFiles.filter(f => {
      const size = f.size / (1024 * 1024); // Size in MB
      if (size > 5) {
        alert(`${f.name} is too large (max 5MB)`);
        return false;
      }
      return true;
    });
    const updated = [...files, ...validFiles];
    setFiles(updated);
    onFilesChange(updated);
  };

  const removeFile = (index) => {
    const updated = files.filter((_, i) => i !== index);
    setFiles(updated);
    onFilesChange(updated);
  };

  const getFileIcon = (mimeType) => {
    if (mimeType?.includes('pdf')) return '📄';
    if (mimeType?.includes('image')) return '🖼️';
    if (mimeType?.includes('word')) return '📝';
    return '📎';
  };

  return (
    <div style={{ marginBottom: '2rem' }}>
      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
        {title}
      </label>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', marginBottom: '1rem' }}>
        Upload maximum {maxFiles} files (PDF, DOC, JPG, PNG). Max 5MB each.
      </p>

      {/* Upload Box */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onClick={handleClick}
        style={{
          border: '2px dashed var(--accent-primary)',
          borderRadius: 'var(--radius-lg)',
          padding: '2rem',
          textAlign: 'center',
          backgroundColor: 'rgba(11, 124, 109, 0.03)',
          cursor: 'pointer',
          transition: 'all var(--transition-base)',
          marginBottom: files.length > 0 ? '1.5rem' : '0'
        }}
      >
        <input
          id="file-input"
          type="file"
          multiple
          accept={acceptedFormats}
          onChange={handleInputChange}
          style={{ display: 'none' }}
        />
        <Upload size={32} color="var(--accent-primary)" style={{ marginBottom: '0.5rem', opacity: 0.7 }} />
        <p style={{ margin: '0.5rem 0 0 0', fontWeight: 600, color: 'var(--text-primary)' }}>
          Drag files here or click to upload
        </p>
        <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
          ({maxFiles - files.length} slots remaining)
        </p>
      </div>

      {/* Uploadedfiles list */}
      {files.length > 0 && (
        <div>
          <p style={{ fontWeight: 600, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
            Uploaded Files ({files.length}/{maxFiles})
          </p>
          {files.map((file, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '0.5rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                <span style={{ fontSize: '1.25rem' }}>{getFileIcon(file.type)}</span>
                <div style={{ flex: 1,overflow: 'hidden' }}>
                  <p style={{ margin: 0, fontWeight: 500, fontSize: '0.9rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {file.name}
                  </p>
                  <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <CheckCircle size={18} color="var(--accent-success)" style={{ flexShrink: 0 }} />
              </div>
              <button
                type="button"
                onClick={() => removeFile(index)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--accent-error)',
                  cursor: 'pointer',
                  padding: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  marginLeft: '0.5rem'
                }}
                title="Remove file"
              >
                <X size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DocumentUpload;
