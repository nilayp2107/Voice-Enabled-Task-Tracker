// src/App.jsx
import SpeechRecognition, { useSpeechRecognition} from 'react-speech-recognition';
import * as chrono from 'chrono-node';
import { format } from 'date-fns';
import React, { useEffect ,useState } from 'react';
import Form from './components/Form';
import Button from './components/Button';
import nlp from 'compromise';

// This defines a function component named 'App'
function App() {
    const [showForm, setShowForm] = useState(false);
    const [tasks, setTasks] = useState([]);
    const [taskToEdit, setTaskToEdit] = useState(null);
    const [searchTerm, setSearchTerm] = useState(''); // ← NEW: Search
    const [selectedStatus, setSelectedStatus] = useState('all'); // ← NEW: Status filter
    const [selectedPriority, setSelectedPriority] = useState('all'); // ← NEW: Priority filter
    const [dueAfter, setDueAfter] = useState(''); // ← NEW: Due date filter (due after this date)
    const [isListening, setIsListening] = useState(false);
    const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();
    const [ voiceData, setVoiceData ] = useState(null);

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
        setVoiceData(null);
    }

    const toggleListening = () => {
        if(isListening){
            SpeechRecognition.stopListening();
            handleVoiceToTask(); // For prasing 
        } else{
            resetTranscript();
            SpeechRecognition.startListening({ continuous: true, language: 'en-US' });
        }
        setIsListening(!isListening);
    };

    const handleVoiceToTask = () => {
        // Convert the text received from the voice to lowercase
        const text1 = transcript.trim().toLowerCase();
        const text = 'Buy milk for the pooja by tomorrow and it is important';
        console.log("handleVoiceToTask: The text received is " + text);
        // Handle error if the size of the text is 0
        if (!text) {
            alert('No speech detected.');
            return;
        }

        // convert the text to doc object
        const doc = nlp(text);
        console.log("handleVoiceToTask: The other text is: " + doc);

        // Extract title: everything before keywords
        let title = text; // the title would be the complete text
        // array of keywords
        const keywords = ['description', 'status', 'priority', 'due', 'on', 'by', 'tomorrow', 'monday', 'friday', 'next week'];
        const keywordIndex = Math.min(
            ...keywords.map(k => text.indexOf(k)).filter(i => i > 0)
        );
        if (keywordIndex > 0) {
            title = text.slice(0, keywordIndex).trim();
            console.log(title);
        }
        else{
            console.log("handleVoiceToTask: No index found");
        }

        let description = '';
        let status = 'todo';
        let priority = 'medium';
        let dueDate = null;

        // Description: after "about", "for", "to", "regarding"
        if (text.includes('about ') || text.includes('for ') || text.includes('regarding ')) {
            const parts = text.split(/about |for |regarding /i);
            if (parts.length > 1) {
            description = parts[1].split(/due|priority|status|on|by/i)[0].trim();
            }
        }
        console.log("Description: " + description);

        // Status
        if (doc.has('done') || doc.has('completed') || doc.has('finished')) status = 'Done';
        else if (doc.has('progress') || doc.has('working') || doc.has('started')) status = 'in-progress';
        else if (doc.has('to-do') || doc.has('ongoing')) status = 'to-do';

        console.log("Status: " + status);

        // Priority
        if (doc.has('high') || doc.has('urgent') || doc.has('important') || doc.has('critical')) priority = 'high';
        else if (doc.has('low') || doc.has('later') || doc.has('not urgent')) priority = 'low';

        console.log("Priority: " + priority);

        // Due Date — compromise + chrono combo (best of both worlds)
        let dateText = '';
        const dateMatches = doc.match('#Date+').out('array');
        if (dateMatches.length > 0) {
            dateText = dateMatches.join(' ');
        } else {
            // Fallback keywords
            const dueWords = text.match(/(due|on|by|for)\s+(.+?)(priority|status|$)/i);
            if (dueWords) dateText = dueWords[2];
        }
        console.log(dateText);
        if (dateText) {
            const parsed = chrono.parseDate(dateText, new Date());
            console.log(parsed);
            dueDate = parsed;
            // if (parsed) {
            // dueDate = Date(format(parsed, 'yyyy-MM-dd'));
            // }
        }

        // Final fallback: if no title, use first sentence
        if (!title) title = text.split('.')[0].trim() || 'New Task';

        setVoiceData({
            title: title.charAt(0).toUpperCase() + title.slice(1),
            description,
            status,
            priority,
            dueDate
        });
        setShowForm(true);
        resetTranscript();
        setIsListening(false);
    };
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
            <div className='flex gap-4'>
                <button
                    onClick={toggleListening}
                    className={`px-6 py-3 rounded-lg font-bold text-white shadow-lg transition ${
                isListening ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
              }`}
              >
                {isListening ? 'Stop Recording' : 'Voice Add'}
              </button>
              <Button onClick={() => { setTaskToEdit(null); setShowForm(true); }} />
            </div>
        </div>

        {isListening && (
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-8 rounded-2xl shadow-2xl mb-8 animate-pulse">
            <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
                <div className="flex space-x-2">
                <div className="w-4 h-4 bg-red-400 rounded-full animate-bounce"></div>
                <div className="w-4 h-4 bg-red-400 rounded-full animate-bounce delay-100"></div>
                <div className="w-4 h-4 bg-red-400 rounded-full animate-bounce delay-200"></div>
                </div>
                <span className="text-2xl font-bold tracking-wider">LISTENING LIVE</span>
            </div>
            
            <button
                onClick={() => {
                resetTranscript();
                }}
                className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm font-medium transition"
            >
                Clear
            </button>
            </div>

            <div className="bg-white/20 backdrop-blur-lg rounded-xl p-6 min-h-32 border-2 border-white/30">
            <p className="text-2xl font-medium leading-relaxed break-words">
                {transcript || 'Speak now...'}
            </p>
            {transcript && (
                <p className="text-sm mt-6 opacity-90 italic">
                Press "Stop Recording" when finished
                </p>
            )}
            </div>
        </div>
        )}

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
            voiceData={voiceData}
          />
        )}
      </div>
    </div>
  );
}

// This makes the 'App' component available to other files (like main.jsx)
export default App;
