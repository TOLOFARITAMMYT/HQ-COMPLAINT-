export interface Complaint {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  category: string;
  details: string;
  fileUrl?: string;
  fileName?: string;
  status: 'pending' | 'in-progress' | 'resolved';
  createdAt: Date;
  updatedAt: Date;
}

export interface ComplaintFormData {
  fullName: string;
  email: string;
  phoneNumber?: string;
  category: string;
  details: string;
}

export interface ComplaintStats {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
}

export const COMPLAINT_CATEGORIES = [
  { value: 'service', label: 'Service' },
  { value: 'billing', label: 'Billing' },
  { value: 'product', label: 'Product' },
  { value: 'staff', label: 'Staff' },
  { value: 'technical', label: 'Technical' },
  { value: 'other', label: 'Other' }
];

export const COMPLAINT_STATUSES = [
  { value: 'pending', label: 'Pending', color: 'yellow' },
  { value: 'in-progress', label: 'In Progress', color: 'blue' },
  { value: 'resolved', label: 'Resolved', color: 'green' }
];