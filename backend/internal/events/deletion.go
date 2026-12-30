package events

import (
	"crypto/subtle"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"syscall"
)

var ErrDeleted = errors.New("list deleted")
var ErrForbidden = errors.New("management denied")

// A waiter may have opened the old event log before deletion replaced it.
// Check the inode after acquiring flock, including on reads and retries.
func checkCurrent(file *os.File) error {
	opened, err := file.Stat()
	if err != nil {
		return err
	}
	current, err := os.Stat(file.Name())
	if err != nil {
		return err
	}
	if !os.SameFile(opened, current) {
		return ErrDeleted
	}
	return nil
}

// Manage authenticates against the first event under the same lock as deletion.
func (s *FileEventStore) Manage(id string, digest []byte, remove bool) error {
	path := s.eventFilePath(id)
	file, err := os.OpenFile(path, os.O_RDWR, 0) // #nosec G304 -- eventFilePath confines the list ID
	if os.IsNotExist(err) {
		return ErrForbidden
	}
	if err != nil {
		return err
	}
	defer file.Close()
	if err := syscall.Flock(int(file.Fd()), syscall.LOCK_EX); err != nil {
		return err
	} // #nosec G115
	if err := checkCurrent(file); err != nil {
		return err
	}
	var first Event
	if err := json.NewDecoder(file).Decode(&first); err != nil {
		return err
	}
	if first.Deleted {
		return ErrDeleted
	}
	if first.Type != EventTypeListCreated || len(first.ManagementHash) == 0 || subtle.ConstantTimeCompare(first.ManagementHash, digest) != 1 {
		return ErrForbidden
	}
	if !remove {
		return nil
	}
	marker, err := os.CreateTemp(filepath.Dir(path), ".deleted-*")
	if err != nil {
		return err
	}
	defer os.Remove(marker.Name())
	defer marker.Close()
	if _, err := marker.WriteString("{\"deleted\":true}\n"); err != nil {
		return err
	}
	if err := marker.Sync(); err != nil {
		return err
	}
	if err := os.Rename(marker.Name(), path); err != nil {
		return err
	}
	if s.onPersist != nil {
		s.onPersist(ActionListDeleted)
	}
	return nil
}
