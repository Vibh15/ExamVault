import React, { useState, useEffect } from 'react';
import { Upload, Download, CheckCircle, XCircle, FileText, LogIn, LogOut, Users, ShieldCheck, BookOpen, Send, Eye, FileCheck2 } from 'lucide-react';

// --- REAL API ---
// This object now makes real fetch requests to your Django backend.
// You will need to create these API endpoints in your Django project.
const API_BASE_URL = 'http://127.0.0.1:8000/api'; // Adjust if your Django port is different

const API = {
  // --- Auth ---
  login: async (username, password) => {
    const response = await fetch(`${API_BASE_URL}/token/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!response.ok) throw new Error('Invalid credentials');
    const data = await response.json();
    // Assuming the token endpoint returns user data along with tokens
    localStorage.setItem('accessToken', data.access);
    localStorage.setItem('refreshToken', data.refresh);
    // You'll need an endpoint to get the current user's details
    return await API.getCurrentUser(data.access);
  },
  getCurrentUser: async (token) => {
      const response = await fetch(`${API_BASE_URL}/user/current/`, {
          headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch user data');
      const user = await response.json();
      return { token, user };
  },
  logout: () => {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
  },

  // --- Data Fetching ---
  apiFetch: async (url, options = {}) => {
      const token = localStorage.getItem('accessToken');
      const headers = {
          'Content-Type': 'application/json',
          ...options.headers,
      };
      if (token) {
          headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}${url}`, { ...options, headers });

      if (response.status === 204) { // No Content
          return null;
      }
      
      const data = await response.json();
      if (!response.ok) {
          // Pass server error message to the client
          throw new Error(data.detail || 'An API error occurred');
      }
      return data;
  },
  
  getTeachers: () => API.apiFetch('/teachers/'),
  getFormChoices: () => API.apiFetch('/choices/'),
  getRequests: (role, username) => {
      // Assuming your backend filters requests based on the authenticated user
      return API.apiFetch('/requests/');
  },
  getFinalizedPapers: () => API.apiFetch('/finalized-papers/'),
  getPaperContent: (requestId) => API.apiFetch(`/requests/${requestId}/content/`),

  // --- Actions ---
  createRequest: (details) => {
      return API.apiFetch('/requests/', {
          method: 'POST',
          body: JSON.stringify(details),
      });
  },
  acceptRequest: (requestId) => {
      return API.apiFetch(`/requests/${requestId}/accept/`, { method: 'POST' });
  },
  finalizePaper: (requestId) => {
      return API.apiFetch(`/requests/${requestId}/finalize/`, { method: 'POST' });
  },
  uploadPaperForRequest: async (requestId, file) => {
      const token = localStorage.getItem('accessToken');
      const formData = new FormData();
      formData.append('file', file);
      formData.append('request_id', requestId);

      const response = await fetch(`${API_BASE_URL}/papers/upload/`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData,
      });
      
      if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'File upload failed');
      }
      return await response.json();
  },
  downloadPaper: async (paperId) => {
    const token = localStorage.getItem('accessToken');
    // This URL will correspond to a new endpoint for finalized papers
    const response = await fetch(`${API_BASE_URL}/finalized-papers/${paperId}/download/`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!response.ok) throw new Error('Download failed');

    const blob = await response.blob();
    const contentDisposition = response.headers.get('content-disposition');
    let filename = `exam_paper_${paperId}.pdf`;
    if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch && filenameMatch.length > 1) {
            filename = filenameMatch[1];
        }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    },
};
// --- END REAL API ---


// --- Reusable Components ---
const Header = ({ user, onLogout }) => (
  <header className="bg-white shadow-md">
    <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
      <div className="flex items-center space-x-3">
        <ShieldCheck className="w-8 h-8 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-800">ExamSystem Secure Portal</h1>
      </div>
      {user && (
        <div className="flex items-center space-x-4">
          <span className="text-gray-600">Welcome, <span className="font-semibold">{user.first_name || user.username}</span> ({user.role})</span>
          <button onClick={onLogout} className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-lg transition duration-300">
            <LogOut className="w-5 h-5" /><span>Logout</span>
          </button>
        </div>
      )}
    </nav>
  </header>
);

const LoadingSpinner = () => (
    <div className="flex justify-center items-center p-8"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>
);

const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6 relative">
                <h3 className="text-xl font-semibold mb-4">{title}</h3>
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800">
                    <XCircle size={24} />
                </button>
                {children}
            </div>
        </div>
    );
};

// --- Page Components ---

const LoginPage = ({ onLogin, error, isLoading }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const handleSubmit = (e) => { e.preventDefault(); if (!isLoading) onLogin(username, password); };
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-xl shadow-lg">
            <div className="text-center">
                <ShieldCheck className="w-16 h-16 mx-auto text-blue-600" />
                <h2 className="mt-4 text-3xl font-extrabold text-gray-900">ExamSystem Portal</h2>
                <p className="mt-2 text-sm text-gray-600">Securely sign in to your account</p>
            </div>
            <form className="space-y-6" onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="username" className="text-sm font-medium text-gray-700">Username</label>
                    <input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="e.g., coe_user" />
                </div>
                <div>
                    <label htmlFor="password" className="text-sm font-medium text-gray-700">Password</label>
                    <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="Your password" />
                </div>
                {error && <p className="text-sm text-red-600 text-center">{error}</p>}
                <div>
                    <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-300">
                        {isLoading ? 'Signing In...' : 'Sign In'}
                    </button>
                </div>
            </form>
        </div>
    </div>
  );
};

const TeacherDashboard = ({ user, token }) => {
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [uploadingFile, setUploadingFile] = useState(null); // {requestId: 'id', file: File}
    const [error, setError] = useState('');

    const fetchRequests = async () => {
        try {
            setIsLoading(true);
            setError('');
            const reqs = await API.getRequests(user.role, user.username);
            setRequests(reqs);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchRequests(); }, [user]);

    const handleAccept = async (requestId) => {
        try {
            await API.acceptRequest(requestId);
            fetchRequests();
        } catch (err) {
            setError(err.message);
        }
    };
    
    const handleFileChange = (e, requestId) => {
        setUploadingFile({ requestId, file: e.target.files[0] });
    };

    const handleUpload = async (requestId) => {
        if (!uploadingFile || uploadingFile.requestId !== requestId) return;
        try {
            await API.uploadPaperForRequest(requestId, uploadingFile.file);
            setUploadingFile(null);
            fetchRequests();
        } catch(err) {
            setError(err.message);
        }
    };

    const getStatusPill = (status) => {
        switch (status) {
            case 'Pending': return 'bg-yellow-100 text-yellow-800';
            case 'Accepted': return 'bg-blue-100 text-blue-800';
            case 'Uploaded': return 'bg-green-100 text-green-800';
            case 'Finalized': return 'bg-purple-100 text-purple-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">My Paper Requests</h2>
            {error && <p className="text-red-500 bg-red-100 p-3 rounded-md mb-4">{error}</p>}
            {isLoading ? <LoadingSpinner /> : (
                <div className="space-y-4">
                    {requests.length > 0 ? requests.map(req => (
                        <div key={req.id} className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center">
                            <div>
                                <p className="font-bold text-lg">{req.subject}</p>
                                <p className="text-sm text-gray-500">Course: {req.course} | Semester: {req.semester} | Branch: {req.branch}</p>
                                <p className="text-sm text-gray-500">Deadline: {req.deadline}</p>
                            </div>
                            <div className="flex items-center space-x-4">
                               <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusPill(req.status)}`}>{req.status}</span>
                               {req.status === 'Pending' && <button onClick={() => handleAccept(req.id)} className="bg-blue-500 text-white px-4 py-2 rounded-lg">Accept</button>}
                               {req.status === 'Accepted' && (
                                   <div className="flex items-center space-x-2">
                                       <input type="file" id={`file-${req.id}`} className="hidden" onChange={(e) => handleFileChange(e, req.id)} />
                                       <label htmlFor={`file-${req.id}`} className="bg-gray-200 px-4 py-2 rounded-lg cursor-pointer">{uploadingFile?.requestId === req.id ? uploadingFile.file.name : 'Select File'}</label>
                                       <button onClick={() => handleUpload(req.id)} disabled={!uploadingFile || uploadingFile.requestId !== req.id} className="bg-green-500 text-white px-4 py-2 rounded-lg disabled:bg-gray-300">Upload</button>
                                   </div>
                               )}
                            </div>
                        </div>
                    )) : <p>You have no pending requests.</p>}
                </div>
            )}
        </div>
    );
};

const COEDashboard = ({ user, token }) => {
    const [view, setView] = useState('track'); // 'track' or 'create'
    const [requests, setRequests] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [choices, setChoices] = useState({ courses: [], semesters: [], branches: [], subjects: [] });
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPaper, setSelectedPaper] = useState(null); // {requestId, paperId, content}
    const [error, setError] = useState('');
    
    const fetchAllData = async () => {
        try {
            setIsLoading(true);
            setError('');
            const [reqs, teachs, formChoices] = await Promise.all([
                API.getRequests('coe'),
                API.getTeachers(),
                API.getFormChoices()
            ]);
            setRequests(reqs);
            setTeachers(teachs);
            setChoices(formChoices);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchAllData(); }, []);

    const handleViewPaper = async (requestId, paperId) => {
        try {
            // Corrected to use requestId as per API definition
            const paper = await API.getPaperContent(requestId);
            setSelectedPaper({ requestId, paperId, content: paper.content });
            setIsModalOpen(true);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleFinalize = async () => {
        try {
            await API.finalizePaper(selectedPaper.requestId);
            setIsModalOpen(false);
            setSelectedPaper(null);
            fetchAllData();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleCreateRequest = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const details = {
            teacher: formData.get('teacher'),
            course: formData.get('course'),
            semester: formData.get('semester'),
            branch: formData.get('branch'),
            subject: formData.get('subject'),
            deadline: formData.get('deadline'),
        };
        try {
            await API.createRequest(details);
            e.target.reset();
            setView('track');
            fetchAllData();
        } catch (err) {
            setError(err.message);
        }
    };
    
    const getStatusPill = (status) => {
        switch (status) {
            case 'Pending': return 'bg-yellow-100 text-yellow-800';
            case 'Accepted': return 'bg-blue-100 text-blue-800';
            case 'Uploaded': return 'bg-green-100 text-green-800';
            case 'Finalized': return 'bg-purple-100 text-purple-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="p-8">
            <div className="flex border-b mb-6">
                <button onClick={() => setView('track')} className={`py-2 px-4 text-lg ${view === 'track' ? 'border-b-2 border-blue-600 font-semibold text-blue-600' : 'text-gray-500'}`}>Track Requests</button>
                <button onClick={() => setView('create')} className={`py-2 px-4 text-lg ${view === 'create' ? 'border-b-2 border-blue-600 font-semibold text-blue-600' : 'text-gray-500'}`}>Create Request</button>
            </div>
            {error && <p className="text-red-500 bg-red-100 p-3 rounded-md mb-4">{error}</p>}
            {isLoading ? <LoadingSpinner /> : (
                <>
                    {view === 'track' && (
                        <div className="space-y-4">
                            {requests.map(req => (
                                <div key={req.id} className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center">
                                    <div>
                                        <p className="font-bold text-lg">{req.subject}</p>
                                        <p className="text-sm text-gray-600">Teacher: {req.teacher?.username || 'N/A'} | Course: {req.course} | Sem: {req.semester} | Branch: {req.branch}</p>
                                        <p className="text-sm text-gray-500">Deadline: {req.deadline}</p>
                                    </div>
                                    <div className="flex items-center space-x-4">
                                        <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusPill(req.status)}`}>{req.status}</span>
                                        {req.status === 'Uploaded' && <button onClick={() => handleViewPaper(req.id, req.paperId)} className="bg-indigo-500 text-white px-4 py-2 rounded-lg flex items-center space-x-2"><Eye size={18}/><span>View & Finalize</span></button>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {view === 'create' && (
                        <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-lg">
                            <h3 className="text-xl font-bold mb-4">New Paper Request</h3>
                            <form onSubmit={handleCreateRequest} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Select Teacher</label>
                                    <select name="teacher" required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                        {teachers.map(t => <option key={t.id} value={t.id}>{t.first_name} {t.last_name} ({t.username})</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Select Course</label>
                                    <select name="course" required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                        {choices.courses.map(c => <option key={c[0]} value={c[0]}>{c[1]}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Select Semester</label>
                                    <select name="semester" required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                        {choices.semesters.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Select Branch</label>
                                    <select name="branch" required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                        {choices.branches.map(b => <option key={b[0]} value={b[0]}>{b[1]}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Select Subject</label>
                                    <select name="subject" required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                        {choices.subjects.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Deadline</label>
                                    <input name="deadline" type="date" required className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                                <button type="submit" className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg flex items-center justify-center space-x-2"><Send size={18}/><span>Send Request</span></button>
                            </form>
                        </div>
                    )}
                </>
            )}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="View & Finalize Paper">
                <div className="p-4 border rounded-md bg-gray-50 mb-4 min-h-[200px]">
                    <h4 className="font-semibold mb-2">Paper Content Preview:</h4>
                    <p className="text-gray-700">{selectedPaper?.content}</p>
                </div>
                <button onClick={handleFinalize} className="w-full bg-green-600 text-white py-2 px-4 rounded-lg flex items-center justify-center space-x-2"><FileCheck2 size={18}/><span>Finalize Paper for Superintendent</span></button>
            </Modal>
        </div>
    );
};

const SuperintendentDashboard = ({ token }) => {
  const [papers, setPapers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingPaperId, setLoadingPaperId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPapers = async () => {
      try {
        setIsLoading(true);
        setError('');
        const approvedPapers = await API.getFinalizedPapers();
        setPapers(approvedPapers);
      } catch (err) {
          setError(err.message);
      } finally {
          setIsLoading(false);
      }
    };
    fetchPapers();
  }, [token]);

  const handleDownload = async (paperId) => {
    setLoadingPaperId(paperId);
    try {
        await API.downloadPaper(paperId);
    } catch(err) {
        setError(err.message);
    } finally {
        setLoadingPaperId(null);
    }
  };

  return (
    <div className="p-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Superintendent Dashboard: Finalized Papers</h2>
        {error && <p className="text-red-500 bg-red-100 p-3 rounded-md mb-4">{error}</p>}
        {isLoading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white rounded-lg shadow overflow-hidden">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="text-left py-3 px-4 uppercase font-semibold text-sm text-gray-600">Subject</th>
                            <th className="text-left py-3 px-4 uppercase font-semibold text-sm text-gray-600">Uploader</th>
                            <th className="text-left py-3 px-4 uppercase font-semibold text-sm text-gray-600">Finalized On</th>
                            <th className="text-center py-3 px-4 uppercase font-semibold text-sm text-gray-600">Action</th>
                        </tr>
                    </thead>
                    <tbody className="text-gray-700">
                        {papers.map((paper) => (
                            <tr key={paper.id} className="border-b border-gray-200 hover:bg-gray-50">
                                <td className="py-3 px-4 flex items-center"><FileText className="w-5 h-5 mr-2 text-gray-400"/>{paper.subject}</td>
                                <td className="py-3 px-4">{paper.uploader?.username || 'N/A'}</td>
                                <td className="py-3 px-4">{new Date(paper.timestamp).toLocaleString()}</td>
                                <td className="py-3 px-4 text-center">
                                    <button onClick={() => handleDownload(paper.id)} disabled={loadingPaperId === paper.id} className="flex items-center justify-center w-full space-x-2 text-white font-semibold py-2 px-4 rounded-lg transition duration-300 bg-purple-500 hover:bg-purple-600 disabled:opacity-50">
                                        {loadingPaperId === paper.id ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <><Download className="w-5 h-5" /><span>Download</span></>}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        )}
    </div>
  );
};


// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthCheckComplete, setIsAuthCheckComplete] = useState(false);

  // Check for existing token on initial load
  useEffect(() => {
      const checkAuth = async () => {
          const accessToken = localStorage.getItem('accessToken');
          if (accessToken) {
              try {
                  const data = await API.getCurrentUser(accessToken);
                  setUser(data.user);
                  setToken(data.token);
              } catch (error) {
                  // Token might be expired, log out
                  API.logout();
              }
          }
          setIsAuthCheckComplete(true);
      };
      checkAuth();
  }, []);

  const handleLogin = async (username, password) => {
    setIsLoading(true);
    setLoginError('');
    try {
      const data = await API.login(username, password);
      setUser(data.user);
      setToken(data.token);
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    API.logout();
    setUser(null);
    setToken(null);
    setLoginError('');
  };

  const renderDashboard = () => {
    if (!user) return null;
    switch (user.role) {
      case 'teacher': return <TeacherDashboard user={user} token={token} />;
      case 'coe': return <COEDashboard user={user} token={token} />;
      case 'superintendent': return <SuperintendentDashboard user={user} token={token} />;
      default: return <p>Unknown role.</p>;
    }
  };
  
  if (!isAuthCheckComplete) {
      return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gray-100 font-sans">
      {!user ? (
        <LoginPage onLogin={handleLogin} error={loginError} isLoading={isLoading} />
      ) : (
        <>
          <Header user={user} onLogout={handleLogout} />
          <main className="container mx-auto px-6 py-8">
            {renderDashboard()}
          </main>
        </>
      )}
    </div>
  );
}
