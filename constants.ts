import { InvoiceSettings } from './types';

export const DEFAULT_SETTINGS: InvoiceSettings = {
  provider: {
    name: "José Luis López Coloma",
    addressLine1: "C/ Olegario Domarco Seller, 49, 2",
    addressLine2: "03206 · Elche (Alicante)",
    nif: "15420428-D",
    email: "hola@jossslopez.com",
    phone: "+34 659 282 494",
    iban: "ES85 2080 3835 6930 4001 2427"
  },
  legalText: "En vista del cumplimiento de la normativa europea 2016/679 sobre Protección de datos (RGPD) le informamos que el tratamiento de los datos proporcionados por Ud. será responsabilidad de JOSÉ LUIS LÓPEZ COLOMA sito en CALLE OLEGARIO DOMARCO SELLER, 49, 2, 03206 · ELCHE (ALICANTE), con el objetivo de realizar la gestión administrativa, contable y fiscal, así como enviarle comunicaciones comerciales sobre nuestros productos y servicios, y que además se compromete a no ceder o comunicar la información a terceros. Puede ejercer sus derechos de acceso, rectificación, cancelación o supresión del tratamiento a través de hola@jossslopez.com",
  ivaRate: 21,
  irpfRate: 15,
};

export const DEFAULT_CLIENT = {
  name: "ESEID DATA BUSINESS SCHOOL, S.L.",
  addressLine1: "Calle de las Dos Doncellas 6, bloque 6, 4ºA,",
  addressLine2: "28906 Getafe (Madrid)",
  nif: "B19764778"
};