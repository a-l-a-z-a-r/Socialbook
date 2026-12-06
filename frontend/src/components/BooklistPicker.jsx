import Icon from './Icon';

const BooklistPicker = ({
  bookTitle,
  booklists,
  picker,
  actionState,
  onOpen,
  onClose,
  onSelect,
  onAdd,
  onCreateList,
  label = false,
}) => {
  const isOpen = picker.openFor === bookTitle;

  return (
    <div className="picker" onClick={(event) => event.stopPropagation()}>
      <button
        className={`btn ${label ? 'btn-secondary' : 'btn-icon btn-ghost'}${isOpen ? ' is-active' : ''}`}
        type="button"
        onClick={() => (isOpen ? onClose() : onOpen(bookTitle))}
        aria-label={`Save ${bookTitle} to a booklist`}
        aria-expanded={isOpen}
        title="Save to booklist"
      >
        <Icon name="plus" size={16} />
        {label && <span>Save to list</span>}
      </button>
      {isOpen && (
        <div className="popover" role="dialog" aria-label="Save to booklist">
          {booklists.length === 0 ? (
            <>
              <p className="popover-title">No booklists yet</p>
              <p className="muted small">Create a list first to start saving books.</p>
              <button className="btn btn-primary btn-sm btn-block" type="button" onClick={onCreateList}>
                Create a booklist
              </button>
            </>
          ) : (
            <>
              <p className="popover-title">Save to booklist</p>
              <select
                className="input"
                value={picker.selectedId}
                onChange={(event) => onSelect(event.target.value)}
                aria-label="Choose booklist"
              >
                {booklists.map((list) => (
                  <option key={list._id} value={list._id}>
                    {list.name}
                  </option>
                ))}
              </select>
              {actionState.error && <p className="field-error">{actionState.error}</p>}
              <div className="popover-actions">
                <button className="btn btn-ghost btn-sm" type="button" onClick={onClose}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  type="button"
                  onClick={() => onAdd(bookTitle, picker.selectedId)}
                  disabled={actionState.loading}
                >
                  {actionState.loading ? 'Saving…' : 'Save'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default BooklistPicker;
