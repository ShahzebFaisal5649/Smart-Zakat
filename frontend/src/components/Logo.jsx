import React from 'react';

const Logo = ({ size = 'medium', variant = 'full' }) => {
  const sizes = {
    small: { logoSize: 32, fontSize: 0.8, subtitleSize: 0.55 },
    medium: { logoSize: 44, fontSize: 1, subtitleSize: 0.65 },
    large: { logoSize: 60, fontSize: 1.3, subtitleSize: 0.8 }
  };

  const config = sizes[size] || sizes.medium;

  if (variant === 'icon-only') {
    return (
      <div
        style={{
          width: config.logoSize,
          height: config.logoSize,
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, #0b7c6d 0%, #045854 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: config.logoSize * 0.55,
          fontWeight: 800,
          boxShadow: 'var(--shadow-lg)',
          flexShrink: 0
        }}
      >
        Z
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: config.logoSize * 0.3, textDecoration: 'none' }}>
      {/* Logo Icon */}
      <div
        style={{
          width: config.logoSize,
          height: config.logoSize,
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, #0b7c6d 0%, #045854 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: config.logoSize * 0.55,
          fontWeight: 800,
          boxShadow: '0 4px 12px rgba(11, 124, 109, 0.25)',
          flexShrink: 0
        }}
      >
        Z
      </div>

      {/* Brand Text */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', lineHeight: 1 }}>
        <div
          style={{
            fontSize: `${config.fontSize}rem`,
            fontWeight: 800,
            color: 'var(--text-primary)',
            letterSpacing: '-0.3px',
            fontFamily: 'var(--font-family-display)'
          }}
        >
          ZakatFlow
        </div>
        <div
          style={{
            fontSize: `${config.subtitleSize}rem`,
            color: 'var(--text-tertiary)',
            fontWeight: 600,
            letterSpacing: '0.5px',
            textTransform: 'uppercase'
          }}
        >
          Zakat Platform
        </div>
      </div>
    </div>
  );
};

export default Logo;
