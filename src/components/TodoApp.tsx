import { useState, useEffect, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Trash2, Plus, LogOut } from 'lucide-react';
import {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  logout,
  type FrappeTodo,
} from '../api/frappe';

interface TodoAppProps {
  user: string;
  onLogout: () => void;
}

export default function TodoApp({ user, onLogout }: TodoAppProps) {
  const [todos, setTodos] = useState<FrappeTodo[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getTodos()
      .then(setTodos)
      .catch(() => setError('Failed to load tasks'))
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    try {
      const todo = await createTodo(inputValue.trim());
      setTodos([todo, ...todos]);
      setInputValue('');
    } catch {
      setError('Failed to add task');
    }
  };

  const handleToggle = async (todo: FrappeTodo) => {
    const newStatus = todo.status === 'Open' ? 'Closed' : 'Open';
    try {
      const updated = await updateTodo(todo.name, newStatus);
      setTodos(todos.map(t => t.name === todo.name ? updated : t));
    } catch {
      setError('Failed to update task');
    }
  };

  const handleDelete = async (name: string) => {
    try {
      await deleteTodo(name);
      setTodos(todos.filter(t => t.name !== name));
    } catch {
      setError('Failed to delete task');
    }
  };

  const handleLogout = async () => {
    await logout().catch(() => {});
    onLogout();
  };

  const activeCount = todos.filter(t => t.status === 'Open').length;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="flex justify-between items-start mb-8">
          <div className="text-left">
            <h1 className="text-4xl font-light tracking-tight text-gray-900">Tasks</h1>
            <p className="mt-2 text-sm text-gray-500">Welcome, {user}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-gray-400 hover:text-gray-900 transition-colors rounded-full hover:bg-gray-200"
            title="Sign out"
          >
            <LogOut size={20} />
          </button>
        </div>

        {error && (
          <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">
            {error}
          </p>
        )}

        <div className="bg-white shadow-sm rounded-2xl overflow-hidden border border-gray-100">
          <form onSubmit={handleAdd} className="p-4 border-b border-gray-100 flex items-center gap-3">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="What needs to be done?"
              className="flex-1 bg-transparent border-none focus:ring-0 text-lg placeholder:text-gray-300 outline-none"
            />
            <button
              type="submit"
              disabled={!inputValue.trim()}
              className="p-2 bg-black text-white rounded-full hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Plus size={20} />
            </button>
          </form>

          <ul className="divide-y divide-gray-50 max-h-[60vh] overflow-y-auto">
            <AnimatePresence initial={false}>
              {loading ? (
                <motion.li
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-8 text-center text-gray-400 text-sm"
                >
                  Loading tasks...
                </motion.li>
              ) : todos.length === 0 ? (
                <motion.li
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-8 text-center text-gray-400 text-sm"
                >
                  No tasks yet. Add one above!
                </motion.li>
              ) : (
                todos.map(todo => (
                  <motion.li
                    key={todo.name}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-3 p-4 group hover:bg-gray-50 transition-colors"
                  >
                    <button
                      onClick={() => handleToggle(todo)}
                      className={`flex-shrink-0 w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                        todo.status === 'Closed'
                          ? 'bg-black border-black text-white'
                          : 'border-gray-300 text-transparent hover:border-gray-400'
                      }`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </button>

                    <span className={`flex-1 text-lg transition-all ${
                      todo.status === 'Closed' ? 'text-gray-400 line-through' : 'text-gray-700'
                    }`}>
                      {todo.description}
                    </span>

                    <button
                      onClick={() => handleDelete(todo.name)}
                      className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all focus:opacity-100 p-1"
                      aria-label="Delete task"
                    >
                      <Trash2 size={18} />
                    </button>
                  </motion.li>
                ))
              )}
            </AnimatePresence>
          </ul>

          {todos.length > 0 && (
            <div className="p-4 bg-gray-50 border-t border-gray-100 text-xs text-gray-500 flex justify-between items-center">
              <span>{activeCount} {activeCount === 1 ? 'item' : 'items'} left</span>
              <button
                onClick={async () => {
                  const closed = todos.filter(t => t.status === 'Closed');
                  await Promise.all(closed.map(t => deleteTodo(t.name)));
                  setTodos(todos.filter(t => t.status === 'Open'));
                }}
                className="hover:text-gray-800 transition-colors"
              >
                Clear completed
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
