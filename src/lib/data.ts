
import type { Product, Customer, Order } from './types';

export const mockProducts: Omit<Product, "id">[] = [
  // General Products
  {
    sku: 'LM-CT-300ML',
    name: 'CeraTec',
    price: 25.5,
    stock: 120,
    image: 'https://picsum.photos/seed/prod-002/400',
    type: 'general',
    category: 'Aditivos',
    description: "Aditivo anti-fricción de alta tecnología para aceite de motor. Reduce la fricción y el desgaste gracias a sus compuestos cerámicos. Para todo tipo de aceites de motor.",
    hint: "engine additive"
  },
  {
    sku: 'LM-IC-250ML',
    name: 'Limpiador de Inyectores',
    price: 15.75,
    stock: 200,
    image: 'https://picsum.photos/seed/prod-004/400',
    type: 'general',
    category: 'Aditivos',
    description: "Elimina depósitos en los inyectores, válvulas de admisión, bujías y en la cámara de combustión y evita que se vuelvan a formar. Mejora el funcionamiento del motor y optimiza los valores de gases de escape.",
    hint: "fuel system"
  },
  
  // Oils
  {
    sku: 'LM-10W60-1L',
    name: 'Synthoil Race Tech GT1 10W-60',
    price: 75.99,
    stock: 45,
    image: 'https://picsum.photos/seed/synthetic/600/400',
    type: 'oil',
    category: 'Aceites de Motor',
    description: "Máximo rendimiento y protección para motores modernos. Ideal para condiciones extremas y largos intervalos de cambio.",
    hint: "synthetic oil"
  },
  {
    sku: 'LM-5W30-5L',
    name: 'Top Tec 4200 5W-30',
    price: 55.0,
    stock: 80,
    image: 'https://picsum.photos/seed/blend/600/400',
    type: 'oil',
    category: 'Aceites de Motor',
    description: "Equilibrio perfecto entre rendimiento y coste. Ofrece mejor protección que el mineral en un amplio rango de temperaturas.",
    hint: "oil blend"
  },
  {
    sku: 'LM-MIN-1L',
    name: 'Aceite Mineral 15W-40',
    price: 25.0,
    stock: 150,
    image: 'https://picsum.photos/seed/conventional/600/400',
    type: 'oil',
    category: 'Aceites de Motor',
    description: "La opción económica para motores más antiguos y de menor exigencia. Proporciona una lubricación fiable.",
    hint: "conventional oil"
  },

  // Treatments
  {
    sku: 'LM-DPF-CLN',
    name: 'Limpiador de Filtro de Partículas',
    price: 35.0,
    stock: 70,
    image: 'https://picsum.photos/seed/dpf-cleaner/600/400',
    type: 'treatment',
    category: 'Tratamientos Diésel',
    description: "Ayuda a la regeneración del DPF, esencial para vehículos diésel modernos, evitando costosas reparaciones.",
    hint: "exhaust system"
  },
  {
    sku: 'LM-GAS-ADD',
    name: 'Aditivo para Gasolina',
    price: 12.50,
    stock: 300,
    image: 'https://picsum.photos/seed/gas-additive/600/400',
    type: 'treatment',
    category: 'Tratamientos Gasolina',
    description: "Mejora el octanaje, limpia las válvulas y protege el sistema de combustible contra la corrosión.",
    hint: "fuel additive"
  },

  // Maintenances
  {
    sku: 'SVC-OIL-CHG',
    name: 'Cambio de Aceite y Filtro',
    price: 120.0,
    stock: 1000,
    image: 'https://picsum.photos/seed/oil-change/600/400',
    type: 'maintenance',
    category: 'Servicios de Taller',
    description: "Servicio esencial para la salud del motor, utilizando aceites y filtros de alta calidad.",
    hint: "oil change"
  },
  {
    sku: 'SVC-ALIGN',
    name: 'Alineación y Balanceo',
    price: 80.0,
    stock: 1000,
    image: 'https://picsum.photos/seed/alignment/600/400',
    type: 'maintenance',
    category: 'Servicios de Taller',
    description: "Ajuste de los ángulos de las ruedas y balanceo de neumáticos para un manejo seguro y uniforme.",
    hint: "tire alignment"
  },
];


export const mockCustomers: Omit<Customer, "id">[] = [
  {
    name: 'Carlos Rodríguez',
    email: 'carlos.r@example.com',
    phone: '+34 612 345 678',
    avatar: 'https://i.pravatar.cc/150?u=cust-001',
    purchaseHistory: ['LM-10W60-1L', 'LM-CT-300ML'],
  },
  {
    name: 'Ana García',
    email: 'ana.g@example.com',
    phone: '+34 698 765 432',
    avatar: 'https://i.pravatar.cc/150?u=cust-002',
    purchaseHistory: ['LM-5W30-5L'],
  },
  {
    name: 'Taller Mecánico Veloz',
    email: 'contacto@tmveloz.com',
    phone: '+34 912 345 678',
    avatar: 'https://i.pravatar.cc/150?u=cust-003',
    purchaseHistory: ['LM-10W60-1L', 'LM-CT-300ML', 'LM-5W30-5L', 'LM-IC-250ML'],
  },
];

export const mockOrders: Omit<Order, "id">[] = [
  {
    customerId: 'cust-001',
    customerName: 'Carlos Rodríguez',
    date: '2024-05-10T10:00:00Z',
    status: 'Entregado',
    total: 101.49,
    items: [],
  },
  {
    customerId: 'cust-002',
    customerName: 'Ana García',
    date: '2024-05-12T11:30:00Z',
    status: 'Enviado',
    total: 55.0,
    items: [],
  },
  {
    customerId: 'cust-003',
    customerName: 'Taller Mecánico Veloz',
    date: '2024-05-15T09:00:00Z',
    status: 'Procesando',
    total: 172.24,
    items: [],
  },
];

// These are now part of mockProducts, so they can be removed.
export const initialOilTypes = [];
export const initialTreatmentTypes = [];
export const initialMaintenanceTypes = [];
