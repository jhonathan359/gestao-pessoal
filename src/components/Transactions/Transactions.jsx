import { TransactionForm } from './TransactionForm';
import { TransactionList } from './TransactionList';

export const Transactions = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
      <div className="lg:col-span-2">
        <TransactionForm />
      </div>
      <div className="lg:col-span-3">
        <TransactionList />
      </div>
    </div>
  );
};
