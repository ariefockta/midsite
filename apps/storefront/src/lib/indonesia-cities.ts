// Data kota Indonesia untuk dropdown checkout
// Subset kota besar + kode pos. Production: pakai API RajaOngkir/Biteship.

export interface CityData {
  city: string;
  province: string;
  postalCode: string;
}

export const INDONESIA_CITIES: CityData[] = [
  { city: "Jakarta Pusat", province: "DKI Jakarta", postalCode: "10110" },
  { city: "Jakarta Utara", province: "DKI Jakarta", postalCode: "14120" },
  { city: "Jakarta Barat", province: "DKI Jakarta", postalCode: "11220" },
  { city: "Jakarta Selatan", province: "DKI Jakarta", postalCode: "12560" },
  { city: "Jakarta Timur", province: "DKI Jakarta", postalCode: "13210" },
  { city: "Bandung", province: "Jawa Barat", postalCode: "40111" },
  { city: "Bekasi", province: "Jawa Barat", postalCode: "17112" },
  { city: "Bogor", province: "Jawa Barat", postalCode: "16111" },
  { city: "Depok", province: "Jawa Barat", postalCode: "16411" },
  { city: "Tangerang", province: "Banten", postalCode: "15111" },
  { city: "Tangerang Selatan", province: "Banten", postalCode: "15310" },
  { city: "Serang", province: "Banten", postalCode: "42111" },
  { city: "Surabaya", province: "Jawa Timur", postalCode: "60111" },
  { city: "Malang", province: "Jawa Timur", postalCode: "65111" },
  { city: "Semarang", province: "Jawa Tengah", postalCode: "50111" },
  { city: "Solo", province: "Jawa Tengah", postalCode: "57111" },
  { city: "Yogyakarta", province: "DI Yogyakarta", postalCode: "55111" },
  { city: "Medan", province: "Sumatera Utara", postalCode: "20111" },
  { city: "Palembang", province: "Sumatera Selatan", postalCode: "30111" },
  { city: "Makassar", province: "Sulawesi Selatan", postalCode: "90111" },
  { city: "Denpasar", province: "Bali", postalCode: "80111" },
  { city: "Balikpapan", province: "Kalimantan Timur", postalCode: "76111" },
  { city: "Manado", province: "Sulawesi Utara", postalCode: "95111" },
  { city: "Pontianak", province: "Kalimantan Barat", postalCode: "78111" },
  { city: "Padang", province: "Sumatera Barat", postalCode: "25111" },
];
