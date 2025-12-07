// src/App.jsx
import Button from './components/Button';
import React, { useEffect ,useState } from 'react';
import Form from './components/Form';
// This defines a function component named 'App'
function App() {
    const [showForm, setShowForm] = useState(false);
    const [tasks, setTasks] = useState([]);
    const [taskToEdit, setTaskToEdit] = useState(null);
    const [searchTerm, setSearchTerm] = useState(''); // ← NEW: Search
    const [selectedStatus, setSelectedStatus] = useState('all'); // ← NEW: Status filter
    const [selectedPriority, setSelectedPriority] = useState('all'); // ← NEW: Priority filter
    const [dueAfter, setDueAfter] = useState(''); // ← NEW: Due date filter (due after this date)

    useEffect(() => {
        fetchTasks();
    }, []);

    const fetchTasks = async () => {
        try{
            const res = await fetch('http://localhost:5000/api/tasks');
            const data = await res.json();
            setTasks(data);
        } catch(err){
            console.error('Error fetching tasks: ', err);
        }
    }

    const handleCreateTask = async (taskData) => {
        const method = taskToEdit ? 'PUT' : 'POST';
        const url = taskToEdit ? `http://localhost:5000/api/tasks/${taskData.id}`
            : 'http://localhost:5000/api/tasks'
        try{
            const res = await fetch(url, {
                method,
                headers: {'Content-Type' : 'application/json'},
                body: JSON.stringify(taskData),
            });

        if(res.ok){
            setTaskToEdit(null);
            fetchTasks();
        }else{
            console.error('Error saving task');
        }

        } catch(err){
            console.error('Error: ', err);
        }
        console.log('New Task Created: ', taskData);
    };

    const handleDelete = async (taskId) => {
        if (!window.confirm('Are you sure you want to delete this task?')) {
            return;
        }

        try {
            const res = await fetch(`http://localhost:5000/api/tasks/${taskId}`, {
            method: 'DELETE',
            });

            if (res.ok) {
            fetchTasks(); // Refresh the list
            } else {
            alert('Failed to delete task');
            }
        } catch (err) {
            console.error('Delete error:', err);
            alert('Error deleting task');
        }
    };

    const openEditForm = (task) => {
        setTaskToEdit(task);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setTaskToEdit(null);
    }

    // ← NEW: Filtered tasks
    const filteredTasks = tasks.filter(task => {
        const matchesSearch = 
        task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesStatus = selectedStatus === 'all' || task.status === selectedStatus;

        const matchesPriority = selectedPriority === 'all' || task.priority === selectedPriority;

        const matchesDue = !dueAfter || (task.dueDate && new Date(task.dueDate) >= new Date(dueAfter));

        return matchesSearch && matchesStatus && matchesPriority && matchesDue;
    });
  // It returns JSX (JavaScript XML), which looks like HTML
return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">My Tasks</h1>
          <Button onClick={() => { setTaskToEdit(null); setShowForm(true); }} />
        </div>

        {/* ← NEW: Filter & Search Bar */}
        <div className="bg-white p-4 rounded-lg shadow-md mb-8 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search title or description..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="all">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="all">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Due After</label>
            <input
              type="date"
              value={dueAfter}
              onChange={(e) => setDueAfter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Task List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tasks.length === 0 ? (
            <p className="text-gray-500">No tasks yet. Create one!</p>
          ) : (
            tasks.map(task => (
            <div key={task._id} className="bg-white p-6 rounded-lg shadow-lg border border-gray-200 relative">
            <h3 className="font-bold text-xl pr-20">{task.title}</h3>
            <p className="text-gray-600 mt-2">{task.description || 'No description'}</p>

            <div className="mt-4 flex items-center justify-between">
                <div className="flex gap-3">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    task.status === 'done' ? 'bg-green-100 text-green-800' :
                    task.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                }`}>
                    {task.status.replace('-', ' ')}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    task.priority === 'high' ? 'bg-red-100 text-red-800' :
                    task.priority === 'medium' ? 'bg-orange-100 text-orange-800' :
                    'bg-blue-100 text-blue-800'
                }`}>
                    {task.priority}
                </span>
                    {task.dueDate && (
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    new Date(task.dueDate) < new Date() && task.status !== 'done'
                    ? 'bg-red-100 text-red-800'  // Overdue!
                    : 'bg-purple-100 text-purple-800'
                }`}>
                    Due {new Date(task.dueDate).toLocaleDateString()}
                </span>
                    )}
                </div>

                <div className="flex gap-3">
                <button
                    onClick={() => openEditForm(task)}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                >
                    Edit
                </button>

                {/* DELETE BUTTON */}
                <button
                    onClick={() => handleDelete(task._id)}
                    className="text-red-600 hover:text-red-800 font-medium"
                >
                    Delete
                </button>
                </div>
            </div>
            </div>
            ))
          )}
        </div>

        {/* Shared Form (Create or Update) */}
        {showForm && (
          <Form
            onClose={closeForm}
            onSubmit={handleCreateTask}
            taskToEdit={taskToEdit}
          />
        )}
      </div>
    </div>
  );
}

// This makes the 'App' component available to other files (like main.jsx)
export default App;
