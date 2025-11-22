import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';
import { InvoiceData, InvoiceSettings } from '../types';

// Using Helvetica as a robust fallback.
// The layout is designed to fit exactly on one A4 page.

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#374151', // Gray-700
    flexDirection: 'column',
    height: '100%',
  },
  // 1. Header Section
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 20,
  },
  // Wrapper for the title to handle the underline border correctly
  headerTitleWrapper: {
    width: '45%',
    borderBottomWidth: 1,
    borderBottomColor: '#6b7280',
    paddingBottom: 5,
  },
  headerTitleText: {
    fontSize: 34,
    color: '#6b7280', // Gray-500
    fontWeight: 'normal',
    lineHeight: 1,
  },
  headerClientLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 5,
  },

  // 2. Info Grid (Provider & Client)
  infoGrid: {
    borderWidth: 1,
    borderColor: '#374151',
    flexDirection: 'row',
    height: 110,
    marginBottom: 20,
  },
  infoLeft: {
    width: '50%',
    padding: 12,
    borderRightWidth: 1,
    borderRightColor: '#374151',
    justifyContent: 'space-between',
  },
  infoRight: {
    width: '50%',
    padding: 12,
    justifyContent: 'space-between',
  },
  
  // Text Styles
  nameText: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 10,
    lineHeight: 1.3,
  },
  metaLabel: {
    fontWeight: 'bold',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  metaValue: {
    fontSize: 10,
    marginLeft: 5,
  },
  metaRow: {
    flexDirection: 'row',
    marginTop: 8,
  },

  // 3. Items Table Container (The Big Box)
  itemsContainer: {
    borderWidth: 1,
    borderColor: '#374151',
    flexGrow: 1, // Takes up remaining space up to the calculations
    marginBottom: 10,
    flexDirection: 'column',
  },
  
  // Table Header
  tableHeader: {
    flexDirection: 'row',
    height: 30,
    alignItems: 'center',
  },
  thConcept: { width: '25%', paddingLeft: 12, fontSize: 9, fontWeight: 'bold', textTransform: 'uppercase', color: '#6b7280' },
  thDetail: { width: '60%', fontSize: 9, fontWeight: 'bold', textTransform: 'uppercase', color: '#6b7280' },
  thPrice: { width: '15%', paddingRight: 12, textAlign: 'right', fontSize: 9, fontWeight: 'bold', textTransform: 'uppercase', color: '#6b7280' },

  // Table Rows (We render them absolutely or in a view, but here we just list them)
  itemRow: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingTop: 8,
  },
  tdConcept: { width: '25%', paddingLeft: 12, fontSize: 10, color: '#6b7280' },
  tdDetail: { width: '60%', fontSize: 10, paddingRight: 10, lineHeight: 1.4 },
  tdPrice: { width: '15%', paddingRight: 12, textAlign: 'right', fontSize: 10 },

  // Subtotal inside the big box at bottom
  subtotalRow: {
    marginTop: 'auto', // Pushes to bottom of container
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  subtotalLabel: { fontSize: 14, color: '#6b7280', marginRight: 15, textTransform: 'uppercase' },
  subtotalValue: { fontSize: 14, fontWeight: 'normal' },

  // 4. Calculations Bar (The horizontal grid)
  calcBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#374151',
    height: 55,
    alignItems: 'center',
    marginBottom: 20,
  },
  calcCol: {
    height: '100%',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  calcLabel: {
    fontSize: 8,
    textTransform: 'uppercase',
    color: '#6b7280',
    marginBottom: 4,
  },
  calcValue: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  calcTotalLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  calcTotalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
  },

  // 5. Footer
  footer: {
    height: 100,
    justifyContent: 'flex-end',
  },
  bankText: {
    fontSize: 11,
    marginBottom: 20,
  },
  bigThanks: {
    fontSize: 16,
    color: '#9ca3af',
    marginBottom: 5,
  },
  contactLine: {
    fontSize: 10,
    marginBottom: 10,
  },
  legalBlock: {
    fontSize: 6,
    color: '#4b5563',
    textAlign: 'justify',
    lineHeight: 1.2,
  },
});

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount);
};

interface Props {
  data: InvoiceData;
  settings: InvoiceSettings;
}

export const InvoicePDF: React.FC<Props> = ({ data, settings }) => {
  const subtotal = data.items.reduce((sum, item) => sum + item.amount, 0);
  const ivaAmount = subtotal * (settings.ivaRate / 100);
  const irpfAmount = subtotal * (settings.irpfRate / 100);
  const total = subtotal + ivaAmount - irpfAmount;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* 1. Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleWrapper}>
            <Text style={styles.headerTitleText}>Factura</Text>
          </View>
          <Text style={styles.headerClientLabel}>Cliente:</Text>
        </View>

        {/* 2. Info Grid */}
        <View style={styles.infoGrid}>
          {/* Provider (Left) */}
          <View style={styles.infoLeft}>
            <View>
              <Text style={styles.nameText}>{settings.provider.name}</Text>
              <Text style={styles.addressText}>{settings.provider.addressLine1}</Text>
              <Text style={styles.addressText}>{settings.provider.addressLine2}</Text>
              <Text style={[styles.addressText, { marginTop: 4 }]}>NIF: {settings.provider.nif}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>FECHA: </Text>
              <Text style={styles.metaValue}>{data.date}</Text>
            </View>
          </View>

          {/* Client (Right) */}
          <View style={styles.infoRight}>
            <View>
              <Text style={styles.nameText}>{data.client.name}</Text>
              <Text style={styles.addressText}>{data.client.addressLine1}</Text>
              <Text style={styles.addressText}>{data.client.addressLine2}</Text>
              <Text style={[styles.addressText, { marginTop: 4 }]}>NIF: {data.client.nif}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Nº DE FACTURA: </Text>
              <Text style={styles.metaValue}>{data.number}</Text>
            </View>
          </View>
        </View>

        {/* 3. Items Big Box */}
        <View style={styles.itemsContainer}>
          {/* Header */}
          <View style={styles.tableHeader}>
            <Text style={styles.thConcept}>CONCEPTO</Text>
            <Text style={styles.thDetail}>DETALLE</Text>
            <Text style={styles.thPrice}>PRECIO</Text>
          </View>

          {/* Rows */}
          <View style={{ flexGrow: 1 }}>
            {data.items.map((item) => (
              <View key={item.id} style={styles.itemRow}>
                <Text style={styles.tdConcept}>{item.concept}</Text>
                <Text style={styles.tdDetail}>{item.detail}</Text>
                <Text style={styles.tdPrice}>{formatCurrency(item.amount)}</Text>
              </View>
            ))}
          </View>

          {/* Subtotal (Inside box) */}
          <View style={styles.subtotalRow}>
            <Text style={styles.subtotalLabel}>SUBTOTAL</Text>
            <Text style={styles.subtotalValue}>{formatCurrency(subtotal)}</Text>
          </View>
        </View>

        {/* 4. Calculation Bar */}
        <View style={styles.calcBar}>
          <View style={[styles.calcCol, { width: '18%' }]}>
            <Text style={styles.calcLabel}>BASE IMPONIBLE</Text>
            <Text style={styles.calcValue}>{formatCurrency(subtotal)}</Text>
          </View>
          <View style={[styles.calcCol, { width: '12%' }]}>
            <Text style={styles.calcLabel}>TIPO % (IVA)</Text>
            <Text style={styles.calcValue}>{settings.ivaRate}%</Text>
          </View>
          <View style={[styles.calcCol, { width: '15%' }]}>
            <Text style={styles.calcLabel}>CUOTA (IVA)</Text>
            <Text style={styles.calcValue}>{formatCurrency(ivaAmount)}</Text>
          </View>
          <View style={[styles.calcCol, { width: '12%' }]}>
            <Text style={styles.calcLabel}>IRPF %</Text>
            <Text style={styles.calcValue}>{settings.irpfRate}%</Text>
          </View>
          <View style={[styles.calcCol, { width: '15%' }]}>
            <Text style={styles.calcLabel}>CUOTA (IRPF)</Text>
            <Text style={styles.calcValue}>– {formatCurrency(irpfAmount)}</Text>
          </View>
          <View style={[styles.calcCol, { width: '28%', alignItems: 'flex-end', paddingRight: 15 }]}>
            <Text style={styles.calcTotalLabel}>TOTAL A PAGAR</Text>
            <Text style={styles.calcTotalValue}>{formatCurrency(total)}</Text>
          </View>
        </View>

        {/* 5. Footer */}
        <View style={styles.footer}>
          <Text style={styles.bankText}>A ingresar en la siguiente cuenta: {settings.provider.iban}</Text>
          
          <Text style={styles.bigThanks}>Gracias por tu confianza</Text>
          <Text style={styles.contactLine}>{settings.provider.phone} · {settings.provider.email}</Text>
          
          <Text style={styles.legalBlock}>
            {settings.legalText}
          </Text>
        </View>

      </Page>
    </Document>
  );
};