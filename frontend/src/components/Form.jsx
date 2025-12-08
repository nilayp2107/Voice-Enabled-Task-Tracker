// src/components/Form.jsx
import React from 'react';

const Form = ({ onClose, onSubmit, taskToEdit, voiceData }) => {
  // Form exists in Create mode or edit Mode
  const isEditMode = !!taskToEdit && !voiceData;
  const isVoiceMode = !!voiceData;

  const data = voiceData || taskToEdit || {
    title: '',
    decsription: '',
    status: 'todo',
    priority: 'medium',
    dueDate: ''
  } 

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = {
      title: e.target.title.value,
      description: e.target.description.value,
      status: e.target.status.value,
      priority: e.target.priority.value,
      dueDate: e.target.dueDate.value || null,
    };

    if(isEditMode){
      formData.id = taskToEdit._id;
    }

    onSubmit(formData); // send data back to parent
    onClose();          // close the form
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">
          {isVoiceMode ? 'Confirm Voice Task' : isEditMode? 'Update Task' : 'Create New Task'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              name="title"
              type="text"
              required
              defaultValue={data.title}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter task title..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              name="description"
              rows="4"
              defaultValue={data.description}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Add details (optional)..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select name="status" defaultValue={data.status} className="w-full px-4 py-3 border border-gray-300 rounded-lg">
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select name="priority" defaultValue={data.priority} className="w-full px-4 py-3 border border-gray-300 rounded-lg">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  name="dueDate"
                  key={data.dueDate ? new Date(data.dueDate).toISOString().split('T')[0] : 'empty'}
                  defaultValue={
                    data.dueDate
                      ? new Date(data.dueDate).toISOString().split('T')[0]
                      : ''
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition"
            >
              {isVoiceMode ? 'Yes, Create It!' : isEditMode ? 'Update Task' : 'Create Task'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-lg transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Form;