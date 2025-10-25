import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { collection, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { ComplaintFormData } from '../types/complaint';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { TextArea } from './ui/TextArea';
import { Modal } from './ui/Modal';
import { CheckCircle, Upload, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

const schema = yup.object({
  fullName: yup.string().required('Full name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  phoneNumber: yup.string(),
  category: yup.string().required('Category is required'),
  details: yup.string().required('Complaint details are required').min(10, 'Please provide more details'),
});

const categories = [
  { value: 'service', label: 'Service' },
  { value: 'billing', label: 'Billing' },
  { value: 'product', label: 'Product' },
  { value: 'staff', label: 'Staff' },
  { value: 'other', label: 'Other' }
];

export const ComplaintForm: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<ComplaintFormData>({
    resolver: yupResolver(schema)
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast.error('File size must be less than 5MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const onSubmit = async (data: ComplaintFormData) => {
    setIsSubmitting(true);
    
    try {
      let fileUrl = '';
      let fileName = '';

      // Upload file if selected
      if (selectedFile) {
        const fileRef = ref(storage, `complaints/${Date.now()}_${selectedFile.name}`);
        const snapshot = await uploadBytes(fileRef, selectedFile);
        fileUrl = await getDownloadURL(snapshot.ref);
        fileName = selectedFile.name;
      }

      // Save complaint to Firestore
      await addDoc(collection(db, 'complaints'), {
        fullName: data.fullName,
        email: data.email,
        phoneNumber: data.phoneNumber || '',
        category: data.category,
        details: data.details,
        fileUrl,
        fileName,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      setShowSuccessModal(true);
      reset();
      setSelectedFile(null);
      toast.success('Complaint submitted successfully!');
    } catch (error) {
      console.error('Error submitting complaint:', error);
      toast.error('Failed to submit complaint. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Submit a Complaint</h1>
          <p className="text-gray-600">We value your feedback and will address your concerns promptly</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Full Name"
                {...register('fullName')}
                error={errors.fullName?.message}
                placeholder="Enter your full name"
              />
              
              <Input
                label="Email Address"
                type="email"
                {...register('email')}
                error={errors.email?.message}
                placeholder="Enter your email"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Phone Number (Optional)"
                type="tel"
                {...register('phoneNumber')}
                error={errors.phoneNumber?.message}
                placeholder="Enter your phone number"
              />
              
              <Select
                label="Complaint Category"
                {...register('category')}
                error={errors.category?.message}
                options={categories}
              />
            </div>

            <TextArea
              label="Complaint Details"
              {...register('details')}
              error={errors.details?.message}
              placeholder="Please describe your complaint in detail..."
              rows={5}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                File Attachment (Optional)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-upload"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <Upload className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    PDF, DOC, DOCX, JPG, PNG up to 5MB
                  </p>
                </label>
                {selectedFile && (
                  <div className="mt-3 flex items-center justify-center text-sm text-blue-600">
                    <FileText size={16} className="mr-1" />
                    {selectedFile.name}
                  </div>
                )}
              </div>
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              className="w-full"
              size="lg"
            >
              Submit Complaint
            </Button>
          </form>
        </div>
      </div>

      <Modal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Complaint Submitted Successfully"
      >
        <div className="text-center">
          <CheckCircle className="mx-auto h-16 w-16 text-green-500 mb-4" />
          <p className="text-gray-600 mb-6">
            Thank you for your feedback. We have received your complaint and will review it shortly. 
            You will receive an email confirmation with your complaint reference number.
          </p>
          <Button onClick={() => setShowSuccessModal(false)}>
            Close
          </Button>
        </div>
      </Modal>
    </div>
  );
};