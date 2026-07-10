import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Key, Save, AlertTriangle, X, ShieldAlert, Check } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: {
    studentName: string;
    registerNumber: string;
    email: string;
  };
  onSave: (updatedProfile: { studentName: string; registerNumber: string }) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  onSave,
}) => {
  const [studentName, setStudentName] = useState(currentProfile.studentName);
  const [registerNumber, setRegisterNumber] = useState(currentProfile.registerNumber);
  const [showConfirm, setShowConfirm] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStudentName(currentProfile.studentName);
      setRegisterNumber(currentProfile.registerNumber);
      setShowConfirm(false);
      setValidationError(null);
    }
  }, [isOpen, currentProfile]);

  const handleSaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!studentName.trim() || !registerNumber.trim()) {
      setValidationError('Student Name and Register Number are required fields.');
      return;
    }

    // Check if anything actually changed
    if (
      studentName.trim() === currentProfile.studentName &&
      registerNumber.trim() === currentProfile.registerNumber
    ) {
      onClose(); // No change, just close
      return;
    }

    setShowConfirm(true);
  };

  const handleConfirmSave = () => {
    onSave({
      studentName: studentName.trim(),
      registerNumber: registerNumber.trim(),
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 dark:bg-black/70 backdrop-blur-md">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
            onClick={onClose}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 15 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="glass-panel bg-white/75 dark:bg-slate-900/70 rounded-3xl p-6 sm:p-7 w-full max-w-md relative z-10 shadow-2xl border border-white/50 dark:border-white/5 overflow-hidden"
          >
            {/* Shimmer line */}
            <div className="absolute top-0 left-0 w-full h-[2.5px] bg-gradient-to-r from-transparent via-[#5B5FEF] to-transparent opacity-60" />

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-350 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <AnimatePresence mode="wait">
              {!showConfirm ? (
                // EDIT STATE
                <motion.div
                  key="edit-state"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#5B5FEF]/10 to-[#8B5CF6]/10 flex items-center justify-center border border-[#5B5FEF]/15">
                      <User className="w-5 h-5 text-[#5B5FEF]" />
                    </div>
                    <div>
                      <h3 className="text-[17px] font-black text-slate-900 dark:text-white tracking-tight">
                        Profile Settings
                      </h3>
                      <p className="text-[11px] text-slate-450 dark:text-slate-400 font-semibold uppercase tracking-wider">
                        Permanent Credentials
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed font-semibold">
                    Change your profile credentials. These fields are used to auto-fill future capstone report headers automatically.
                  </p>

                  {validationError && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-start gap-2.5 mb-4 text-xs text-red-500 font-semibold">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{validationError}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveClick} className="space-y-4">
                    {/* Read-only Email Field to show context */}
                    <div className="space-y-1.5 opacity-60">
                      <label className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        Registered Email
                      </label>
                      <div className="w-full h-11 px-4 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm font-medium flex items-center text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800">
                        {currentProfile.email}
                      </div>
                    </div>

                    {/* Student Name */}
                    <div className="space-y-1.5">
                      <label htmlFor="modal-studentName" className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Student Name <span className="text-red-500 font-bold">*</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                        <input
                          id="modal-studentName"
                          type="text"
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          className="w-full h-11 pl-10 pr-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium outline-none focus:border-[#5B5FEF] focus:ring-4 focus:ring-[#5B5FEF]/10 dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Register Number */}
                    <div className="space-y-1.5">
                      <label htmlFor="modal-registerNumber" className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Register Number <span className="text-red-500 font-bold">*</span>
                      </label>
                      <div className="relative">
                        <Key className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
                        <input
                          id="modal-registerNumber"
                          type="text"
                          value={registerNumber}
                          onChange={(e) => setRegisterNumber(e.target.value)}
                          className="w-full h-11 pl-10 pr-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium outline-none focus:border-[#5B5FEF] focus:ring-4 focus:ring-[#5B5FEF]/10 dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Footer buttons */}
                    <div className="flex gap-3 pt-3">
                      <button
                        type="button"
                        onClick={onClose}
                        className="btn-saas-secondary h-11 text-xs flex-1 rounded-xl"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-saas-primary h-11 text-xs flex-1 rounded-xl bg-gradient-to-r from-[#5B5FEF] to-[#8B5CF6]"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save Changes
                      </button>
                    </div>
                  </form>
                </motion.div>
              ) : (
                // CONFIRM STATE
                <motion.div
                  key="confirm-state"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center border border-yellow-500/15">
                      <ShieldAlert className="w-5 h-5 text-yellow-500" />
                    </div>
                    <div>
                      <h3 className="text-[17px] font-black text-slate-900 dark:text-white tracking-tight">
                        Confirm Changes
                      </h3>
                      <p className="text-[11px] text-yellow-500 font-semibold uppercase tracking-wider">
                        Verification Required
                      </p>
                    </div>
                  </div>

                  <div className="bg-yellow-500/5 dark:bg-yellow-500/10 border border-yellow-500/25 rounded-2xl p-4 flex flex-col gap-2 mb-6">
                    <p className="text-xs text-yellow-800 dark:text-yellow-400 font-semibold leading-relaxed">
                      You are about to modify your permanent academic details. This update will:
                    </p>
                    <ul className="list-disc pl-4 text-[11px] text-yellow-750 dark:text-yellow-400/90 font-medium space-y-1">
                      <li>Overwrite your current saved details in LocalStorage.</li>
                      <li>Apply as the default credentials for all future reports.</li>
                      <li>Not modify the current active report unless you reset it.</li>
                    </ul>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowConfirm(false)}
                      className="btn-saas-secondary h-11 text-xs flex-1 rounded-xl"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmSave}
                      className="btn-saas-primary h-11 text-xs flex-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 border-emerald-400/30 hover:from-emerald-600 hover:to-teal-600 shadow-[0_4px_16px_rgba(16,185,129,0.25)]"
                    >
                      <Check className="w-4 h-4 text-white" />
                      Confirm Update
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>,
        document.body
      )}
    </AnimatePresence>
  );
};
