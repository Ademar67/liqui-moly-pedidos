

export type ProductType = 'general' | 'oil' | 'treatment' | 'maintenance';

export type Product = {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  image: string;
  
  // Unified fields
  type: ProductType; 
  category: string; // e.g., 'Aceites de Motor', 'Aditivos', 'Servicios'
  description?: string;
  hint?: string;

  // Optional link to technical sheet
  technicalSheetUrl?: string;
  technicalSheetName?: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  purchaseHistory: string[];
};

type OrderItem = {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
}

export type Order = {
  id: string;
  customerId: string;
  customerName: string;
  date: string; // Should be ISO string format
  status: 'Pendiente' | 'Procesando' | 'Enviado' | 'Entregado' | 'Cancelado';
  total: number;
  items: OrderItem[];
  notes?: string;
  paymentTerms?: string;
};

export type Quote = {
  id: string;
  customerName: string;
  date: string;
  total: number;
  status: 'Borrador' | 'Enviada' | 'Aceptada' | 'Rechazada';
};

export type TechnicalSheet = {
  id: string;
  productSku: string; // Link to product
  name: string;
  fileName: string;
  fileType: string;
  fileUrl: string; // Data URI of the file content
  createdAt: string; // ISO string format
};
