// customer/components/ComplaintModal.jsx
import React, { useState, useEffect, useRef } from 'react';
import { FaTimes, FaImage, FaPaperPlane, FaCheck, FaTimesCircle, FaGift, FaMoneyBillWave, FaSpinner, FaTrash, FaCloudUploadAlt } from 'react-icons/fa';
import API from '../../services/axios';
import { getSocket } from '../../services/axios';
import toast from 'react-hot-toast';

const ComplaintModal = ({ order, onClose, onSuccess }) => {
  const [issue, setIssue] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [complaint, setComplaint] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [offerResponse, setOfferResponse] = useState(null);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(0);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const fileInputRef = useRef(null);

  const issueOptions = [
    { value: "food_quality", label: "Poor Food Quality" },
    { value: "missing_items", label: "Missing Items" },
    { value: "wrong_items", label: "Wrong Items Received" },
    { value: "delayed", label: "Delayed Delivery" },
    { value: "rude_delivery", label: "Rude Delivery Partner" },
    { value: "other", label: "Other" }
  ];

  // Check for existing complaint on mount
  useEffect(() => {
    const checkExistingComplaint = async () => {
      const orderId = order?.id || order?._id;
      if (!orderId) {
        setLoading(false);
        return;
      }
      
      try {
        console.log('Checking existing complaint for order:', orderId);
        const response = await API.get("/customer/complaints");
        
        const existing = response.data?.data?.find(c => {
          const complaintOrderId = typeof c.order === 'object' ? c.order?._id : c.order;
          return complaintOrderId === orderId || c.order === orderId;
        });
        
        if (existing) {
          setComplaint(existing);
          setMessages(existing.messages || []);
        }
        setLoading(false);
      } catch (error) {
        console.error('Error checking existing complaint:', error);
        setLoading(false);
      }
    };
    
    checkExistingComplaint();
  }, [order]);

  // Setup socket connection
  useEffect(() => {
    if (!complaint?._id) return;

    const setupSocket = () => {
      const socket = getSocket();
      if (socket) {
        socketRef.current = socket;
        socket.off(`complaint_${complaint._id}`);
        socket.on(`complaint_${complaint._id}`, (data) => {
          setMessages(prev => [...prev, data.message]);
          scrollToBottom();
        });
      }
    };

    setupSocket();

    return () => {
      if (socketRef.current && complaint?._id) {
        socketRef.current.off(`complaint_${complaint._id}`);
      }
    };
  }, [complaint]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // ✅ Convert file to base64
  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  // ✅ Compress image before upload (optional)
  const compressImage = (base64, maxWidth = 1024) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    });
  };

  // ✅ Handle photo upload with compression
  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    // Limit to 5 photos
    if (photos.length + files.length > 5) {
      toast.error('Maximum 5 photos allowed');
      return;
    }
    
    setUploadingPhotos(true);
    setUploadProgress(0);
    
    const newPhotos = [...photos];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is too large (max 5MB)`);
        continue;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image`);
        continue;
      }
      
      try {
        // Convert to base64
        let base64 = await fileToBase64(file);
        
        // Compress image
        base64 = await compressImage(base64, 1024);
        
        newPhotos.push({ 
          url: base64, 
          file: file,
          name: file.name,
          size: file.size
        });
        
        setUploadProgress(((i + 1) / files.length) * 100);
      } catch (error) {
        console.error('Error processing image:', error);
        toast.error(`Failed to process ${file.name}`);
      }
    }
    
    setPhotos(newPhotos);
    setUploadingPhotos(false);
    setUploadProgress(0);
    
    // Clear file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePhoto = (index) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleCreateComplaint = async (e) => {
    e.preventDefault();
    
    if (!issue) {
      toast.error('Please select an issue type');
      return;
    }
    
    if (!description || description.trim() === '') {
      toast.error('Please provide a description');
      return;
    }
    
    if (description.length > 500) {
      toast.error('Description must be less than 500 characters');
      return;
    }
    
    const orderId = order?.id || order?._id;
    if (!orderId) {
      toast.error('Invalid order ID');
      return;
    }

    setSubmitting(true);
    const loadingToast = toast.loading('Submitting complaint...');
    
    try {
      // Extract just the base64 strings from photos
      const photoUrls = photos.map(p => p.url);
      
      const response = await API.post("/customer/complaints", {
        orderId: orderId,
        issue: issue,
        description: description.trim(),
        photos: photoUrls
      });

      if (response.data.success) {
        toast.success('Complaint submitted successfully!', { id: loadingToast });
        setComplaint(response.data.data);
        setMessages(response.data.data.messages || []);
        onSuccess?.();
        scrollToBottom();
      } else {
        toast.error(response.data.message || 'Failed to submit complaint', { id: loadingToast });
      }
    } catch (error) {
      console.error('Error submitting complaint:', error);
      
      if (error.response?.data?.message === 'You have already submitted a complaint for this order') {
        toast.error('You have already submitted a complaint for this order', { id: loadingToast });
      } else {
        toast.error(error.response?.data?.message || 'Failed to submit complaint', { id: loadingToast });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      const response = await API.post(`/customer/complaints/${complaint._id}/message`, {
        message: newMessage.trim()
      });

      if (response.data.success) {
        setMessages(response.data.data.messages);
        setNewMessage('');
        scrollToBottom();
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error(error.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleRespondToOffer = async (action) => {
    setOfferResponse(action);
    const loadingToast = toast.loading('Processing...');
    
    try {
      const response = await API.post(`/customer/complaints/${complaint._id}/respond`, { action });
      if (response.data.success) {
        setComplaint(response.data.data);
        toast.success(action === 'accept' ? 'Offer accepted! Thank you.' : 'Offer rejected.', { id: loadingToast });
        setTimeout(() => {
          onClose();
          onSuccess?.();
        }, 2000);
      }
    } catch (error) {
      console.error('Error responding to offer:', error);
      toast.error(error.response?.data?.message || 'Failed to respond', { id: loadingToast });
    }
  };

  const renderOfferCard = () => {
    if (!complaint?.resolution) return null;
    if (complaint.resolution.acceptedAt || complaint.resolution.rejectedAt) return null;

    const offer = complaint.resolution;
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
        <h4 className="font-semibold text-green-800 mb-2">Resolution Offer</h4>
        {offer.type === 'discount' && (
          <div className="flex items-center gap-2 text-green-700 mb-2">
            <FaGift />
            <span>Discount Coupon: <strong>{offer.discountCode}</strong></span>
            <span className="text-sm">({offer.discountAmount}% off)</span>
          </div>
        )}
        {offer.type === 'refund' && (
          <div className="flex items-center gap-2 text-green-700 mb-2">
            <FaMoneyBillWave />
            <span>Partial Refund: ₹{offer.refundAmount}</span>
          </div>
        )}
        <p className="text-sm text-gray-600 mb-3">{offer.message}</p>
        <div className="flex gap-3">
          <button
            onClick={() => handleRespondToOffer('accept')}
            className="flex-1 bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition flex items-center justify-center gap-2"
          >
            <FaCheck size={14} /> Accept Offer
          </button>
          <button
            onClick={() => handleRespondToOffer('reject')}
            className="flex-1 border border-red-500 text-red-500 py-2 rounded-lg hover:bg-red-50 transition flex items-center justify-center gap-2"
          >
            <FaTimesCircle size={14} /> Reject
          </button>
        </div>
      </div>
    );
  };

  const renderChat = () => {
    if (!complaint) return null;

    const isResolved = complaint.status === 'resolved' || complaint.status === 'closed';

    return (
      <div className="mt-4 border-t pt-4">
        <div className="h-80 overflow-y-auto mb-3 space-y-3 p-2 bg-gray-50 rounded-lg">
          {messages.length === 0 ? (
            <div className="text-center text-gray-400 py-8">
              No messages yet. Your complaint is being reviewed.
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.senderRole === 'customer' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[70%] p-3 rounded-lg ${
                  msg.senderRole === 'customer'
                    ? 'bg-orange-500 text-white rounded-br-none'
                    : 'bg-gray-200 text-gray-800 rounded-bl-none'
                }`}>
                  <p className="text-sm">{msg.message}</p>
                  {msg.isOffer && msg.offerDetails && (
                    <div className="mt-2 text-xs bg-white/20 rounded p-1">
                      Offer: {msg.offerDetails.message}
                    </div>
                  )}
                  <p className="text-xs mt-1 opacity-70">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {!isResolved && (
          <div className="flex gap-2">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Type your message..."
              className="flex-1 border rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              rows="2"
            />
            <button
              onClick={handleSendMessage}
              disabled={sending || !newMessage.trim()}
              className="px-4 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 transition flex items-center justify-center"
            >
              {sending ? <FaSpinner className="animate-spin" size={18} /> : <FaPaperPlane size={18} />}
            </button>
          </div>
        )}

        {isResolved && (
          <div className="text-center text-green-600 text-sm py-2">
            ✓ Complaint resolved
          </div>
        )}
      </div>
    );
  };

  // Loading state
  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl p-8 text-center">
          <FaSpinner className="animate-spin text-orange-500 text-3xl mx-auto mb-4" />
          <p className="text-gray-500">Loading complaint details...</p>
        </div>
      </div>
    );
  }

  // Initial complaint form
  if (!complaint) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center p-4 border-b sticky top-0 bg-white">
            <h2 className="text-xl font-semibold">Report Issue</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <FaTimes />
            </button>
          </div>

          <form onSubmit={handleCreateComplaint} className="p-4 space-y-4">
            {/* Order Info */}
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-sm text-gray-600">Order #{order?.orderId || order?.id?.slice(-8)}</p>
              <p className="text-xs text-gray-400 mt-1">Restaurant: {order?.restaurant || order?.vendor?.name}</p>
            </div>

            {/* Issue Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Issue Type *</label>
              <select
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                required
              >
                <option value="">Select issue type</option>
                {issueOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe the issue in detail..."
                rows="4"
                maxLength="500"
                className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                required
              />
              <p className="text-xs text-gray-400 mt-1">{description.length}/500 characters</p>
            </div>

            {/* Photo Upload Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Upload Photos (Optional)
                <span className="text-xs text-gray-400 ml-2">Max 5 photos</span>
              </label>
              
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-orange-400 transition-colors">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/jpg,image/webp"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                  id="photo-upload"
                  ref={fileInputRef}
                  disabled={uploadingPhotos}
                />
                <label
                  htmlFor="photo-upload"
                  className="cursor-pointer inline-flex flex-col items-center gap-2 text-orange-500 hover:text-orange-600"
                >
                  {uploadingPhotos ? (
                    <>
                      <FaSpinner className="animate-spin text-2xl" />
                      <span className="text-sm">Uploading... {Math.round(uploadProgress)}%</span>
                    </>
                  ) : (
                    <>
                      <FaCloudUploadAlt className="text-3xl" />
                      <span className="text-sm">Click or drag to upload photos</span>
                      <span className="text-xs text-gray-400">JPG, PNG, WebP (max 5MB each)</span>
                    </>
                  )}
                </label>
              </div>
              
              {/* Photo Previews */}
              {photos.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-2">{photos.length} photo(s) selected</p>
                  <div className="flex flex-wrap gap-2">
                    {photos.map((photo, idx) => (
                      <div key={idx} className="relative group">
                        <img 
                          src={photo.url} 
                          alt={`Preview ${idx + 1}`} 
                          className="w-20 h-20 object-cover rounded-lg border border-gray-200"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <FaTrash size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-orange-500 text-white py-2 rounded-lg hover:bg-orange-600 disabled:opacity-50 transition flex items-center justify-center gap-2"
              >
                {submitting ? <FaSpinner className="animate-spin" size={16} /> : null}
                {submitting ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Complaint status view
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center p-4 border-b sticky top-0 bg-white">
          <div>
            <h2 className="text-xl font-semibold">Complaint Status</h2>
            <p className="text-sm text-gray-500">Order #{complaint.order?.orderId || complaint.order}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <FaTimes />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {/* Photos Display */}
          {complaint.photos && complaint.photos.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-medium text-gray-500 mb-2">Attached Photos ({complaint.photos.length})</p>
              <div className="flex flex-wrap gap-2">
                {complaint.photos.map((photo, idx) => (
                  <img
                    key={idx}
                    src={photo}
                    alt={`Complaint evidence ${idx + 1}`}
                    className="w-20 h-20 object-cover rounded-lg border border-gray-200 cursor-pointer hover:opacity-80 transition"
                    onClick={() => window.open(photo, '_blank')}
                  />
                ))}
              </div>
            </div>
          )}

          <div className={`mb-4 p-3 rounded-lg ${
            complaint.status === 'resolved' || complaint.status === 'closed' ? 'bg-green-100' :
            complaint.status === 'pending' ? 'bg-yellow-100' :
            complaint.status === 'in_review' ? 'bg-blue-100' :
            'bg-red-100'
          }`}>
            <p className="text-sm font-medium">
              Status: {complaint.status?.toUpperCase()}
            </p>
            {complaint.resolvedAt && (
              <p className="text-xs mt-1 opacity-70">
                Resolved on: {new Date(complaint.resolvedAt).toLocaleDateString()}
              </p>
            )}
          </div>

          {renderOfferCard()}
          {renderChat()}
        </div>
      </div>
    </div>
  );
};

export default ComplaintModal;