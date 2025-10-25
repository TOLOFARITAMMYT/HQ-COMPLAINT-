import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Complaint } from '../../types/complaint';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { 
  Search, 
  Filter, 
  Eye, 
  Trash2, 
  Download,
  Calendar,
  Mail,
  Phone,
  FileText,
  ExternalLink,
  Clock,
  CheckCircle,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export const ComplaintsList: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [filteredComplaints, setFilteredComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchComplaints();
  }, []);

  useEffect(() => {
    filterComplaints();
  }, [complaints, searchTerm, statusFilter, categoryFilter]);

  const fetchComplaints = async () => {
    try {
      const complaintsRef = collection(db, 'complaints');
      const q = query(complaintsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const complaintsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as Complaint[];

      setComplaints(complaintsData);
    } catch (error) {
      console.error('Error fetching complaints:', error);
      toast.error('Failed to fetch complaints');
    } finally {
      setLoading(false);
    }
  };

  const filterComplaints = () => {
    let filtered = complaints;

    if (searchTerm) {
      filtered = filtered.filter(complaint =>
        complaint.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
        complaint.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter) {
      filtered = filtered.filter(complaint => complaint.status === statusFilter);
    }

    if (categoryFilter) {
      filtered = filtered.filter(complaint => complaint.category === categoryFilter);
    }

    setFilteredComplaints(filtered);
  };

  const updateComplaintStatus = async (complaintId: string, newStatus: string) => {
    setUpdating(true);
    try {
      const complaintRef = doc(db, 'complaints', complaintId);
      await updateDoc(complaintRef, {
        status: newStatus,
        updatedAt: new Date()
      });

      setComplaints(prev => prev.map(complaint =>
        complaint.id === complaintId
          ? { ...complaint, status: newStatus as any, updatedAt: new Date() }
          : complaint
      ));

      if (selectedComplaint?.id === complaintId) {
        setSelectedComplaint(prev => prev ? { ...prev, status: newStatus as any } : null);
      }

      toast.success('Status updated successfully');
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const deleteComplaint = async (complaintId: string) => {
    if (!confirm('Are you sure you want to delete this complaint? This action cannot be undone.')) return;

    try {
      await deleteDoc(doc(db, 'complaints', complaintId));
      setComplaints(prev => prev.filter(complaint => complaint.id !== complaintId));
      toast.success('Complaint deleted successfully');
      
      if (selectedComplaint?.id === complaintId) {
        setShowDetailModal(false);
        setSelectedComplaint(null);
      }
    } catch (error) {
      console.error('Error deleting complaint:', error);
      toast.error('Failed to delete complaint');
    }
  };

  const exportComplaints = () => {
    const csvContent = [
      ['Name', 'Email', 'Phone', 'Category', 'Status', 'Date', 'Details'].join(','),
      ...filteredComplaints.map(complaint => [
        complaint.fullName,
        complaint.email,
        complaint.phoneNumber || '',
        complaint.category,
        complaint.status,
        format(complaint.createdAt, 'yyyy-MM-dd'),
        `"${complaint.details.replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `complaints-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-yellow-700 bg-yellow-100 border-yellow-200';
      case 'in-progress':
        return 'text-blue-700 bg-blue-100 border-blue-200';
      case 'resolved':
        return 'text-green-700 bg-green-100 border-green-200';
      default:
        return 'text-gray-700 bg-gray-100 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock size={14} />;
      case 'in-progress':
        return <AlertTriangle size={14} />;
      case 'resolved':
        return <CheckCircle size={14} />;
      default:
        return <FileText size={14} />;
    }
  };

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'in-progress', label: 'In Progress' },
    { value: 'resolved', label: 'Resolved' }
  ];

  const categoryOptions = [
    { value: '', label: 'All Categories' },
    { value: 'service', label: 'Service' },
    { value: 'billing', label: 'Billing' },
    { value: 'product', label: 'Product' },
    { value: 'staff', label: 'Staff' },
    { value: 'technical', label: 'Technical' },
    { value: 'other', label: 'Other' }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Complaints Management</h2>
          <p className="text-gray-600">View and manage all customer complaints</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button 
            variant="secondary" 
            onClick={fetchComplaints}
            className="flex items-center"
          >
            <RefreshCw size={16} className="mr-2" />
            Refresh
          </Button>
          <Button 
            variant="secondary" 
            onClick={exportComplaints}
            className="flex items-center"
          >
            <Download size={16} className="mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <Input
              placeholder="Search complaints..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={statusOptions}
          />
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={categoryOptions}
          />
          <div className="flex items-center text-sm text-gray-600">
            <Filter size={16} className="mr-2" />
            {filteredComplaints.length} of {complaints.length} complaints
          </div>
        </div>
      </div>

      {/* Complaints Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Complainant
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredComplaints.map((complaint) => (
                <tr key={complaint.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{complaint.fullName}</div>
                      <div className="text-sm text-gray-500">{complaint.email}</div>
                      {complaint.phoneNumber && (
                        <div className="text-xs text-gray-400">{complaint.phoneNumber}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full capitalize">
                      {complaint.category}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(complaint.status)}`}>
                      {getStatusIcon(complaint.status)}
                      <span className="ml-1 capitalize">{complaint.status.replace('-', ' ')}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <div>{format(complaint.createdAt, 'MMM dd, yyyy')}</div>
                    <div className="text-xs text-gray-400">{format(complaint.createdAt, 'HH:mm')}</div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setSelectedComplaint(complaint);
                          setShowDetailModal(true);
                        }}
                      >
                        <Eye size={14} className="mr-1" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => deleteComplaint(complaint.id)}
                      >
                        <Trash2 size={14} className="mr-1" />
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredComplaints.length === 0 && (
          <div className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No complaints found</h3>
            <p className="text-gray-500">
              {searchTerm || statusFilter || categoryFilter
                ? 'Try adjusting your filters to see more results'
                : 'No complaints have been submitted yet'
              }
            </p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Complaint Details"
        size="lg"
      >
        {selectedComplaint && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-lg font-semibold text-gray-900">{selectedComplaint.fullName}</h4>
                <p className="text-sm text-gray-500">Complaint ID: {selectedComplaint.id}</p>
              </div>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedComplaint.status)}`}>
                {getStatusIcon(selectedComplaint.status)}
                <span className="ml-2 capitalize">{selectedComplaint.status.replace('-', ' ')}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Contact Information */}
              <div className="space-y-4">
                <h5 className="text-sm font-medium text-gray-900 border-b border-gray-200 pb-2">Contact Information</h5>
                <div className="space-y-3">
                  <div className="flex items-center text-sm">
                    <Mail size={16} className="mr-3 text-gray-400 flex-shrink-0" />
                    <span className="text-gray-900">{selectedComplaint.email}</span>
                  </div>
                  {selectedComplaint.phoneNumber && (
                    <div className="flex items-center text-sm">
                      <Phone size={16} className="mr-3 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-900">{selectedComplaint.phoneNumber}</span>
                    </div>
                  )}
                  <div className="flex items-center text-sm">
                    <Calendar size={16} className="mr-3 text-gray-400 flex-shrink-0" />
                    <span className="text-gray-900">{format(selectedComplaint.createdAt, 'PPP p')}</span>
                  </div>
                </div>
              </div>
              
              {/* Status Management */}
              <div className="space-y-4">
                <h5 className="text-sm font-medium text-gray-900 border-b border-gray-200 pb-2">Status Management</h5>
                <div className="space-y-3">
                  <Select
                    value={selectedComplaint.status}
                    onChange={(e) => updateComplaintStatus(selectedComplaint.id, e.target.value)}
                    options={[
                      { value: 'pending', label: 'Pending' },
                      { value: 'in-progress', label: 'In Progress' },
                      { value: 'resolved', label: 'Resolved' }
                    ]}
                  />
                  <p className="text-xs text-gray-500">
                    Last updated: {format(selectedComplaint.updatedAt, 'PPP p')}
                  </p>
                </div>
              </div>
            </div>

            {/* Complaint Details */}
            <div className="space-y-4">
              <h5 className="text-sm font-medium text-gray-900 border-b border-gray-200 pb-2">Complaint Details</h5>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center mb-2">
                  <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full capitalize">
                    {selectedComplaint.category}
                  </span>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">{selectedComplaint.details}</p>
              </div>
            </div>

            {/* File Attachment */}
            {selectedComplaint.fileUrl && (
              <div className="space-y-4">
                <h5 className="text-sm font-medium text-gray-900 border-b border-gray-200 pb-2">Attachment</h5>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <FileText size={20} className="text-gray-400" />
                    <span className="text-sm font-medium text-gray-900">
                      {selectedComplaint.fileName || 'Attachment'}
                    </span>
                  </div>
                  <a
                    href={selectedComplaint.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    <ExternalLink size={14} className="mr-1" />
                    Open
                  </a>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <Button
                variant="secondary"
                onClick={() => setShowDetailModal(false)}
              >
                Close
              </Button>
              <Button
                variant="danger"
                onClick={() => deleteComplaint(selectedComplaint.id)}
              >
                <Trash2 size={16} className="mr-2" />
                Delete
              </Button>
              <Button
                loading={updating}
                onClick={() => updateComplaintStatus(selectedComplaint.id, 'resolved')}
                disabled={selectedComplaint.status === 'resolved'}
              >
                <CheckCircle size={16} className="mr-2" />
                Mark as Resolved
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};