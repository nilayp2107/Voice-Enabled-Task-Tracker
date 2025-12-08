// src/App.jsx
import React, { useEffect, useState } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import * as chrono from 'chrono-node';
import { format } from 'date-fns';
import nlp from 'compromise';
import Form from './components/Form';
import Button from './components/Button';

function App() {
  const [showForm, setShowForm] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [voiceData, setVoiceData] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [dueAfter, setDueAfter] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'list'

  const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/tasks');
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    }
  };

  const handleCreateTask = async (taskData) => {
    const method = taskToEdit ? 'PUT' : 'POST';
    const url = taskToEdit
      ? `http://localhost:5000/api/tasks/${taskData.id}`
      : 'http://localhost:5000/api/tasks';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData),
      });
      if (res.ok) {
        setTaskToEdit(null);
        setVoiceData(null);
        fetchTasks();
      }
    } catch (err) {
      console.error('Error saving task:', err);
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    await fetch(`http://localhost:5000/api/tasks/${taskId}`, { method: 'DELETE' });
    fetchTasks();
  };

  const handleStatusChange = async (taskId, newStatus) => {
    await fetch(`http://localhost:5000/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    fetchTasks();
  };

  const openEditForm = (task) => {
    setTaskToEdit(task);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setTaskToEdit(null);
    setVoiceData(null);
  };

  const toggleListening = () => {
    if (isListening) {
      SpeechRecognition.stopListening();
      handleVoiceToTask();
    } else {
      resetTranscript();
      SpeechRecognition.startListening({ continuous: true, language: 'en-US' });
    }
    setIsListening(!isListening);
  };

    const handleVoiceToTask = () => {
        // Convert the text received from the voice to lowercase
        const text = transcript.trim().toLowerCase();
        //const text = 'Remind me to send the project proposal to the client by next Wednesday, its high priority'
        //const text = 'Create a task to review the pull request for the authentication module with high priority by tomorrow evening';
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

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = selectedStatus === 'all' || task.status === selectedStatus;
    const matchesPriority = selectedPriority === 'all' || task.priority === selectedPriority;
    const matchesDue = !dueAfter || (task.dueDate && new Date(task.dueDate) >= new Date(dueAfter));
    return matchesSearch && matchesStatus && matchesPriority && matchesDue;
  });

  if (!browserSupportsSpeechRecognition) {
    return <div>Browser doesn't support speech recognition.</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800">My Tasks</h1>
          <div className="flex gap-4 items-center">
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
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-8 rounded-2xl shadow-2xl mb-8">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-4">
                <div className="flex space-x-2">
                  <div className="w-4 h-4 bg-red-400 rounded-full animate-bounce"></div>
                  <div className="w-4 h-4 bg-red-400 rounded-full animate-bounce delay-100"></div>
                  <div className="w-4 h-4 bg-red-400 rounded-full animate-bounce delay-200"></div>
                </div>
                <span className="text-2xl font-bold">LISTENING...</span>
              </div>
              <button onClick={resetTranscript} className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm">
                Clear
              </button>
            </div>
            <div className="bg-white/20 backdrop-blur rounded-xl p-6">
              <p className="text-2xl font-medium">{transcript || 'Speak now...'}</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white p-6 rounded-xl shadow mb-8 grid grid-cols-1 md:grid-cols-4 gap-6">
          <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search..." className="px-4 py-3 border rounded-lg" />
          <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} className="px-4 py-3 border rounded-lg">
            <option value="all">All Status</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <select value={selectedPriority} onChange={e => setSelectedPriority(e.target.value)} className="px-4 py-3 border rounded-lg">
            <option value="all">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input type="date" value={dueAfter} onChange={e => setDueAfter(e.target.value)} className="px-4 py-3 border rounded-lg" />
        </div>

        {/* View Toggle */}
        <div className="flex justify-end mb-6">
          <div className="bg-gray-200 rounded-lg p-1 flex">
            <button onClick={() => setViewMode('list')} className={`px-6 py-2 rounded-md font-medium ${viewMode === 'list' ? 'bg-white text-blue-600 shadow' : 'text-gray-600'}`}>List</button>
            <button onClick={() => setViewMode('kanban')} className={`px-6 py-2 rounded-md font-medium ${viewMode === 'kanban' ? 'bg-white text-blue-600 shadow' : 'text-gray-600'}`}>Kanban</button>
          </div>
        </div>

        {/* KANBAN VIEW */}
        {viewMode === 'kanban' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {['todo', 'in-progress', 'done'].map(status => (
              <div key={status} className="bg-gray-50 rounded-xl p-6">
                <h3 className="font-bold text-xl mb-4 capitalize text-gray-700">
                  {status.replace('-', ' ')} ({filteredTasks.filter(t => t.status === status).length})
                </h3>
                <div className="space-y-4">
                  {filteredTasks
                    .filter(t => t.status === status)
                    .map(task => (
                      <div
                        key={task._id}
                        draggable
                        onDragStart={e => e.dataTransfer.setData('taskId', task._id)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => {
                          e.preventDefault();
                          const id = e.dataTransfer.getData('taskId');
                          handleStatusChange(id, status);
                        }}
                        className="bg-white p-5 rounded-lg shadow hover:shadow-lg cursor-move border"
                      >
                        <h4 className="font-bold">{task.title}</h4>
                        {task.description && <p className="text-sm text-gray-600 mt-1">{task.description}</p>}
                        <div className="mt-3 flex gap-2 flex-wrap">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            task.priority === 'high' ? 'bg-red-100 text-red-800' :
                            task.priority === 'medium' ? 'bg-orange-100 text-orange-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>{task.priority}</span>
                          {task.dueDate && (
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              new Date(task.dueDate) < new Date() && task.status !== 'done' ? 'bg-red-100 text-red-800' : 'bg-purple-100 text-purple-800'
                            }`}>
                              Due {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <div className="mt-3 flex justify-end gap-3 text-sm">
                          <button onClick={() => openEditForm(task)} className="text-blue-600">Edit</button>
                          <button onClick={() => handleDelete(task._id)} className="text-red-600">Delete</button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* LIST VIEW */}
        {viewMode === 'list' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredTasks.length === 0 ? (
              <p className="col-span-full text-center text-xl text-gray-500">No tasks found.</p>
            ) : (
              filteredTasks.map(task => (
                <div key={task._id} className="bg-white p-6 rounded-xl shadow-lg border">
                  <h3 className="font-bold text-xl">{task.title}</h3>
                  {task.description && <p className="text-gray-600 mt-2">{task.description}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      task.status === 'done' ? 'bg-green-100 text-green-800' :
                      task.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>{task.status.replace('-', ' ')}</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      task.priority === 'high' ? 'bg-red-100 text-red-800' :
                      task.priority === 'medium' ? 'bg-orange-100 text-orange-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>{task.priority}</span>
                    {task.dueDate && (
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        new Date(task.dueDate) < new Date() && task.status !== 'done' ? 'bg-red-100 text-red-800' : 'bg-purple-100 text-purple-800'
                      }`}>
                        Due {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex justify-end gap-4">
                    <button onClick={() => openEditForm(task)} className="text-blue-600 font-medium">Edit</button>
                    <button onClick={() => handleDelete(task._id)} className="text-red-600 font-medium">Delete</button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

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

export default App;