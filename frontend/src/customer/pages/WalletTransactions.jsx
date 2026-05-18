import { useState, useEffect } from "react";
import { FaArrowLeft, FaSpinner, FaWallet, FaArrowUp, FaArrowDown } from "react-icons/fa";
import API from "../../services/axios";

function WalletTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState(0);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const [transactionsRes, balanceRes] = await Promise.all([
        API.get("/customer/me/wallet/transactions"),
        API.get("/customer/me/wallet/balance")
      ]);
      
      if (transactionsRes.data.success) {
        setTransactions(transactionsRes.data.data);
      }
      if (balanceRes.data.success) {
        setBalance(balanceRes.data.data.balance);
      }
    } catch (error) {
      console.error("Error fetching transactions:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getTransactionIcon = (type) => {
    if (type === 'credit') return <FaArrowDown className="text-green-500" />;
    return <FaArrowUp className="text-red-500" />;
  };

  const getTransactionColor = (type) => {
    return type === 'credit' ? 'text-green-600' : 'text-red-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <FaSpinner className="animate-spin text-orange-500 text-3xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      <div className="max-w-md mx-auto px-4 pt-4">
        
        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <button onClick={() => window.history.back()} className="p-2">
            <FaArrowLeft className="text-gray-600" />
          </button>
          <h1 className="text-xl font-extrabold text-gray-800">Wallet Transactions</h1>
        </div>

        {/* Balance Card */}
        <div className="bg-gradient-to-r from-orange-500 to-yellow-400 rounded-2xl p-5 mb-5 text-white">
          <div className="flex items-center gap-2 mb-2">
            <FaWallet />
            <p className="text-sm opacity-90">Wallet Balance</p>
          </div>
          <p className="text-3xl font-bold">₹{balance}</p>
        </div>

        {/* Transactions List */}
        {transactions.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center">
            <div className="text-5xl mb-3">💰</div>
            <p className="text-gray-400 font-medium">No transactions yet</p>
            <p className="text-xs text-gray-300 mt-1">Add money to your wallet to get started</p>
          </div>
        ) : (
          <div className="space-y-2">
            {transactions.map((txn) => (
              <div key={txn._id} className="bg-white rounded-xl p-3 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    {getTransactionIcon(txn.type)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">
                      {txn.type === 'credit' ? 'Money Added' : 'Payment Made'}
                    </p>
                    <p className="text-xs text-gray-400">{formatDate(txn.createdAt)}</p>
                  </div>
                </div>
                <p className={`font-bold ${getTransactionColor(txn.type)}`}>
                  {txn.type === 'credit' ? '+' : '-'} ₹{txn.amount}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default WalletTransactions;