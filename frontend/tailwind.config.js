export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#0f172a',
        panel: '#f4f6fb',
        ink: '#101828',
        soft: '#6b7280',
        brand: '#315efb',
        teal: '#0f766e',
        rose: '#e11d48',
        amber: '#d97706',
        success: '#16a34a'
      },
      borderRadius: {
        '4xl': '2rem'
      },
      boxShadow: {
        soft: '0 10px 30px rgba(15,23,42,0.08)'
      }
    }
  },
  plugins: []
}
