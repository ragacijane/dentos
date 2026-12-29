import { createTheme } from '@mui/material/styles';

/** Boje koje ne pripadaju MUI paleti, a koriste se na više mesta. */
export const brand = {
  deep: '#0C2F35',
  deepSoft: '#164148',
  mint: '#DDF1EC',
  ground: '#F1F5F5',
  line: '#DCE5E5',
  chart: ['#00897B', '#7A5AC8', '#C96F12'],
};

export const theme = createTheme({
  palette: {
    primary: { main: '#0A7568', dark: '#075A50', light: '#3C9C90', contrastText: '#fff' },
    secondary: { main: '#0C2F35' },
    error: { main: '#C62F3B' },
    warning: { main: '#B35C00' },
    success: { main: '#1D7A46' },
    info: { main: '#2B62B8' },
    text: { primary: '#10272C', secondary: '#53686C' },
    background: { default: brand.ground, paper: '#FFFFFF' },
    divider: brand.line,
  },
  shape: { borderRadius: 5 },
  typography: {
    fontFamily: '"Figtree Variable", "Segoe UI", system-ui, sans-serif',
    h1: { fontSize: '2.5rem', fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.08 },
    h4: { fontSize: '1.625rem', fontWeight: 700, letterSpacing: '-0.018em', lineHeight: 1.2 },
    h5: { fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.012em' },
    h6: { fontSize: '1.0625rem', fontWeight: 700, letterSpacing: '-0.006em', lineHeight: 1.35 },
    subtitle1: { fontWeight: 600, lineHeight: 1.4 },
    subtitle2: { fontWeight: 600, fontSize: '0.875rem' },
    body2: { fontSize: '0.875rem' },
    caption: { fontSize: '0.8125rem', lineHeight: 1.45 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButtonBase: { styleOverrides: { root: { fontFamily: 'inherit' } } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 40, borderRadius: 8 }, sizeLarge: { minHeight: 48 }, sizeSmall: { minHeight: 34 } },
    },
    MuiPaper: { styleOverrides: { outlined: { borderColor: brand.line } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600, borderRadius: 7 } } },
    MuiTab: { styleOverrides: { root: { minHeight: 48, fontSize: '0.9375rem' } } },
    MuiTableCell: { styleOverrides: { root: { borderColor: brand.line }, head: { fontWeight: 600, color: '#53686C', fontSize: '0.8125rem' } } },
    MuiTooltip: { styleOverrides: { tooltip: { fontSize: '0.8125rem', background: brand.deep } } },
    MuiInputBase: { styleOverrides: { input: { '@media (max-width:600px)': { fontSize: 16 } } } },
  },
});
