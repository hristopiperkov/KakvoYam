import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import Screen from '../../components/common/Screen';
import { Colors, Radius, Spacing } from '../../constants/theme';
import {
  getDiaryDay,
  getDiarySession,
  getFoodEntries,
  createFoodEntry,
  updateFoodEntry,
  deleteFoodEntry,
  uploadMealPhoto,
  getMealPhotoUrl,
  deleteMealPhoto,
} from '../../api/diary.api';

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const mealTypes = [
  { label: 'Breakfast', value: 'breakfast' },
  { label: 'Morning snack', value: 'morning_snack' },
  { label: 'Lunch', value: 'lunch' },
  { label: 'Afternoon snack', value: 'afternoon_snack' },
  { label: 'Dinner', value: 'dinner' },
  { label: 'Evening snack', value: 'evening_snack' },
  { label: 'Other', value: 'other' },
];

const units = [
  { label: 'Grams (g)', value: 'g' },
  { label: 'Kilograms (kg)', value: 'kg' },
  { label: 'Millilitres (ml)', value: 'ml' },
  { label: 'Litres (l)', value: 'l' },
  { label: 'Piece', value: 'piece' },
  { label: 'Slice', value: 'slice' },
  { label: 'Portion', value: 'portion' },
  { label: 'Cup', value: 'cup' },
  { label: 'Tablespoon', value: 'tbsp' },
  { label: 'Teaspoon', value: 'tsp' },
  { label: 'Other', value: 'other' },
];


async function fetchDiaryDayData(dayId) {
  if (!dayId) {
    throw new Error('Diary day ID is missing.');
  }

  const dayData = await getDiaryDay(dayId);
  const [sessionData, entryData] = await Promise.all([
    getDiarySession(dayData.session_id),
    getFoodEntries(dayData.id),
  ]);

  const entriesWithPhotos = await Promise.all(
    (entryData || []).map(async (entry) => {
      if (!entry.photo_path) {
        return { ...entry, photoUrl: null };
      }

      try {
        const photoUrl = await getMealPhotoUrl(entry.photo_path);
        return { ...entry, photoUrl };
      } catch {
        return { ...entry, photoUrl: null, photoLoadError: true };
      }
    })
  );

  return { dayData, sessionData, entriesWithPhotos };
}

const mealLabels = Object.fromEntries(
  mealTypes.map((item) => [item.value, item.label])
);

function formatDate(value) {
  if (!value) return 'Date unavailable';

  const [year, month, day] = value.slice(0, 10).split('-').map(Number);

  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function OptionModal({ visible, title, options, selected, onSelect, onClose }) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalCard} onPress={() => {}}>
          <Text style={styles.modalTitle}>{title}</Text>

          {options.map((option) => (
            <Pressable
              key={option.value}
              style={[
                styles.modalOption,
                selected === option.value && styles.modalOptionSelected,
              ]}
              onPress={() => {
                onSelect(option.value);
                onClose();
              }}
            >
              <Text
                style={[
                  styles.modalOptionText,
                  selected === option.value && styles.modalOptionTextSelected,
                ]}
              >
                {option.label}
              </Text>

              {selected === option.value && (
                <Ionicons name="checkmark" size={19} color={Colors.primary} />
              )}
            </Pressable>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function DiaryDayDetailsScreen({ dayId }) {
  const [day, setDay] = useState(null);
  const [session, setSession] = useState(null);
  const [entries, setEntries] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [mealType, setMealType] = useState('breakfast');
  const [foodName, setFoodName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('g');
  const [mealTime, setMealTime] = useState('');
  const [preparation, setPreparation] = useState('');
  const [notes, setNotes] = useState('');
  const [isHomemade, setIsHomemade] = useState(false);

  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [showMealPicker, setShowMealPicker] = useState(false);
  const [showUnitPicker, setShowUnitPicker] = useState(false);

  const isDraft = session?.status === 'draft';

  useEffect(() => {
    let isActive = true;

    fetchDiaryDayData(dayId)
      .then(({ dayData, sessionData, entriesWithPhotos }) => {
        if (!isActive) return;

        setError('');
        setDay(dayData);
        setSession(sessionData);
        setEntries(entriesWithPhotos);
      })
      .catch((err) => {
        if (isActive) {
          setError(err.message || 'Unable to load this diary day.');
        }
      })
      .finally(() => {
        if (isActive) {
          setLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [dayId]);

  async function retryLoading() {
    setLoading(true);
    setError('');

    try {
      const { dayData, sessionData, entriesWithPhotos } =
        await fetchDiaryDayData(dayId);
      setDay(dayData);
      setSession(sessionData);
      setEntries(entriesWithPhotos);
    } catch (err) {
      setError(err.message || 'Unable to load this diary day.');
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setMealType('breakfast');
    setFoodName('');
    setQuantity('');
    setUnit('g');
    setMealTime('');
    setPreparation('');
    setNotes('');
    setIsHomemade(false);
    setSelectedPhoto(null);
    setRemoveExistingPhoto(false);
    setEditingEntry(null);
    setShowForm(false);
    setError('');
  }

  function startEditing(entry) {
    setEditingEntry(entry);
    setMealType(entry.meal_type);
    setFoodName(entry.food_name);
    setQuantity(String(entry.quantity));
    setUnit(entry.unit);
    setMealTime(entry.meal_time?.slice(0, 5) || '');
    setPreparation(entry.preparation || '');
    setNotes(entry.notes || '');
    setIsHomemade(entry.is_homemade);
    setSelectedPhoto(null);
    setRemoveExistingPhoto(false);
    setShowForm(true);
    setError('');
  }

  async function handlePickedPhoto(result) {
    if (result.canceled || !result.assets?.length) return;

    const asset = result.assets[0];

    if (!asset.base64) {
      setError('Unable to process this photo. Please select it again.');
      return;
    }

    const estimatedSize = Math.ceil((asset.base64.length * 3) / 4);

    if (estimatedSize > MAX_PHOTO_SIZE) {
      setError('The selected photo is larger than 5 MB. Please choose another.');
      return;
    }

    setSelectedPhoto({
      ...asset,
      mimeType: 'image/jpeg',
    });
    setRemoveExistingPhoto(false);
    setError('');
  }

  async function pickFromGallery() {
    if (!isDraft || photoBusy) return;

    try {
      setPhotoBusy(true);
      setError('');

      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Allow KakvoYam to access your photos so you can attach a meal image.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      await handlePickedPhoto(result);
    } catch (err) {
      setError(err.message || 'Unable to open your photo gallery.');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function takeMealPhoto() {
    if (!isDraft || photoBusy) return;

    try {
      setPhotoBusy(true);
      setError('');

      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Camera permission required',
          'Allow KakvoYam to use your camera to photograph meals.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      await handlePickedPhoto(result);
    } catch (err) {
      setError(err.message || 'Unable to open your camera.');
    } finally {
      setPhotoBusy(false);
    }
  }

  function removeSelectedPhoto() {
    if (selectedPhoto) {
      setSelectedPhoto(null);
      if (editingEntry?.photo_path) {
        setRemoveExistingPhoto(true);
      }
      return;
    }

    setRemoveExistingPhoto(true);
  }

  async function handleSaveEntry() {
    const trimmedName = foodName.trim();
    const parsedQuantity = Number(quantity);

    if (!trimmedName) {
      setError('Please enter the name of the food.');
      return;
    }

    if (trimmedName.length > 120) {
      setError('Food name cannot exceed 120 characters.');
      return;
    }

    if (
      !quantity.trim() ||
      !Number.isFinite(parsedQuantity) ||
      parsedQuantity <= 0
    ) {
      setError('Please enter a quantity greater than zero.');
      return;
    }

    if (
      mealTime.trim() &&
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(mealTime.trim())
    ) {
      setError('Enter the meal time in HH:MM format, for example 08:30.');
      return;
    }

    if (!isDraft) {
      setError('This diary has already been submitted and cannot be changed.');
      return;
    }

    let uploadedPhotoPath = null;
    const previousPhotoPath = editingEntry?.photo_path || null;

    try {
      setSaving(true);
      setError('');

      if (selectedPhoto) {
        uploadedPhotoPath = await uploadMealPhoto(dayId, selectedPhoto);
      }

      const photoPath = uploadedPhotoPath ||
        (removeExistingPhoto ? null : previousPhotoPath);

      const entryData = {
        meal_type: mealType,
        food_name: trimmedName,
        quantity: parsedQuantity,
        unit,
        meal_time: mealTime.trim() ? `${mealTime.trim()}:00` : null,
        preparation: preparation.trim() || null,
        notes: notes.trim() || null,
        is_homemade: isHomemade,
        photo_path: photoPath,
      };

      let savedEntry;

      if (editingEntry) {
        savedEntry = await updateFoodEntry(editingEntry.id, entryData);
      } else {
        savedEntry = await createFoodEntry({
          ...entryData,
          diary_day_id: dayId,
        });
      }

      let photoUrl = null;

      if (savedEntry.photo_path) {
        try {
          photoUrl = await getMealPhotoUrl(savedEntry.photo_path);
        } catch {
          photoUrl = null;
        }
      }

      const updatedEntry = {
        ...savedEntry,
        photoUrl,
      };

      if (editingEntry) {
        setEntries((previous) =>
          previous.map((entry) =>
            entry.id === savedEntry.id ? updatedEntry : entry
          )
        );
      } else {
        setEntries((previous) => [...previous, updatedEntry]);
      }

      resetForm();

      if (previousPhotoPath && previousPhotoPath !== savedEntry.photo_path) {
        try {
          await deleteMealPhoto(previousPhotoPath);
        } catch {
          setError(
            'Your meal was saved, but the previous photo could not be removed from storage.'
          );
        }
      }
    } catch (err) {
      if (uploadedPhotoPath) {
        try {
          await deleteMealPhoto(uploadedPhotoPath);
        } catch {
          // The database save failed; cleanup is best-effort.
        }
      }

      setError(err.message || 'Unable to save this food entry.');
    } finally {
      setSaving(false);
    }
  }

  function handleDeleteEntry(entry) {
    Alert.alert(
      'Delete food entry',
      `Are you sure you want to delete "${entry.food_name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingId(entry.id);
              setError('');

              await deleteFoodEntry(entry.id);
              setEntries((previous) =>
                previous.filter((item) => item.id !== entry.id)
              );

              if (entry.photo_path) {
                try {
                  await deleteMealPhoto(entry.photo_path);
                } catch {
                  setError(
                    'Food entry deleted, but its photo could not be removed from storage.'
                  );
                }
              }
            } catch (err) {
              setError(err.message || 'Unable to delete this entry.');
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <Screen eyebrow="YOUR FOOD LOG" title="Diary day.">
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.stateText}>Loading your meals...</Text>
        </View>
      </Screen>
    );
  }

  if (error && !day) {
    return (
      <Screen eyebrow="YOUR FOOD LOG" title="Diary day.">
        <View style={styles.stateCard}>
          <Ionicons
            name="alert-circle-outline"
            size={32}
            color={Colors.danger || '#FF5555'}
          />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.primaryButton} onPress={() => void retryLoading()}>
            <Text style={styles.primaryButtonText}>TRY AGAIN</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const title = `Day ${day.day_number}`;
  const previewUri = selectedPhoto?.uri ||
    (!removeExistingPhoto ? editingEntry?.photoUrl : null);
  const canRemovePhoto = Boolean(
    selectedPhoto || (editingEntry?.photo_path && !removeExistingPhoto)
  );

  return (
    <Screen
      eyebrow="YOUR FOOD LOG"
      title={`${title}.`}
      subtitle={formatDate(day.diary_date)}
    >
      <View style={styles.overviewCard}>
        <View style={styles.overviewIcon}>
          <Ionicons name="restaurant-outline" size={26} color={Colors.primary} />
        </View>

        <View style={styles.overviewCopy}>
          <Text style={styles.overviewTitle}>
            {entries.length} food {entries.length === 1 ? 'entry' : 'entries'}
          </Text>
          <Text style={styles.overviewSubtitle}>
            {isDraft
              ? 'Your diary is saved as a draft.'
              : 'This diary has been submitted.'}
          </Text>
        </View>

        <View style={[styles.statusBadge, !isDraft && styles.statusBadgeSubmitted]}>
          <Text style={styles.statusText}>
            {(session.status || 'unknown').toUpperCase()}
          </Text>
        </View>
      </View>

      {!isDraft && (
        <View style={styles.readOnlyNotice}>
          <Ionicons name="lock-closed-outline" size={19} color={Colors.textMuted} />
          <Text style={styles.noticeText}>
            This diary is read-only because it has been submitted.
          </Text>
        </View>
      )}

      {!!error && (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={18}
            color={Colors.danger || '#FF5555'}
          />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {isDraft && !showForm && (
        <Pressable
          style={styles.primaryButton}
          onPress={() => {
            setError('');
            setEditingEntry(null);
            setSelectedPhoto(null);
            setRemoveExistingPhoto(false);
            setShowForm(true);
          }}
        >
          <Ionicons name="add-circle-outline" size={20} color={Colors.black} />
          <Text style={styles.primaryButtonText}>ADD FOOD ENTRY</Text>
        </Pressable>
      )}

      {showForm && isDraft && (
        <View style={styles.formCard}>
          <View style={styles.formHeader}>
            <Text style={styles.formTitle}>
              {editingEntry ? 'EDIT FOOD ENTRY' : 'NEW FOOD ENTRY'}
            </Text>

            <Pressable onPress={resetForm} disabled={saving}>
              <Ionicons
                name="close-circle-outline"
                size={24}
                color={Colors.textMuted}
              />
            </Pressable>
          </View>

          <Text style={styles.fieldLabel}>MEAL TYPE</Text>
          <Pressable
            style={styles.selector}
            onPress={() => setShowMealPicker(true)}
          >
            <Text style={styles.selectorText}>{mealLabels[mealType]}</Text>
            <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
          </Pressable>

          <Text style={styles.fieldLabel}>FOOD NAME *</Text>
          <TextInput
            style={styles.input}
            value={foodName}
            onChangeText={setFoodName}
            placeholder="e.g. Grilled chicken breast"
            placeholderTextColor={Colors.textMuted}
            maxLength={120}
            editable={!saving}
            returnKeyType="next"
          />

          <Text style={styles.fieldLabel}>QUANTITY *</Text>
          <View style={styles.quantityRow}>
            <TextInput
              style={[styles.input, styles.quantityInput]}
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="decimal-pad"
              placeholder="e.g. 150"
              placeholderTextColor={Colors.textMuted}
              editable={!saving}
            />

            <Pressable
              style={styles.unitSelector}
              onPress={() => setShowUnitPicker(true)}
            >
              <Text style={styles.selectorText}>{unit}</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.textMuted} />
            </Pressable>
          </View>

          <Text style={styles.fieldLabel}>MEAL TIME (OPTIONAL)</Text>
          <TextInput
            style={styles.input}
            value={mealTime}
            onChangeText={setMealTime}
            placeholder="HH:MM, e.g. 08:30"
            placeholderTextColor={Colors.textMuted}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            editable={!saving}
          />

          <Text style={styles.fieldLabel}>PREPARATION (OPTIONAL)</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={preparation}
            onChangeText={setPreparation}
            placeholder="How was the food prepared?"
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            editable={!saving}
          />

          <Text style={styles.fieldLabel}>ADDITIONAL NOTES</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Ingredients, sauces, drinks or other details..."
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            editable={!saving}
          />

          <Text style={styles.fieldLabel}>MEAL PHOTO</Text>

          {previewUri ? (
            <View style={styles.photoPreview}>
              <Image
                source={{ uri: previewUri }}
                style={styles.photoPreviewImage}
                resizeMode="cover"
              />
            </View>
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons name="image-outline" size={28} color={Colors.textMuted} />
              <Text style={styles.photoPlaceholderText}>
                Add a photo of your meal (optional)
              </Text>
              <Text style={styles.photoHintText}>Maximum file size: 5 MB</Text>
            </View>
          )}

          <View style={styles.photoButtons}>
            <Pressable
              style={[styles.photoButton, photoBusy && styles.disabledButton]}
              onPress={takeMealPhoto}
              disabled={photoBusy || saving}
            >
              {photoBusy ? (
                <ActivityIndicator color={Colors.primary} />
              ) : (
                <>
                  <Ionicons name="camera-outline" size={19} color={Colors.primary} />
                  <Text style={styles.photoButtonText}>CAMERA</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={[styles.photoButton, photoBusy && styles.disabledButton]}
              onPress={pickFromGallery}
              disabled={photoBusy || saving}
            >
              <Ionicons name="images-outline" size={19} color={Colors.primary} />
              <Text style={styles.photoButtonText}>GALLERY</Text>
            </Pressable>
          </View>

          {canRemovePhoto && (
            <Pressable
              style={styles.removePhotoButton}
              onPress={removeSelectedPhoto}
              disabled={saving || photoBusy}
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color={Colors.danger || '#FF5555'}
              />
              <Text style={styles.removePhotoText}>REMOVE PHOTO</Text>
            </Pressable>
          )}

          <Pressable
            style={[styles.toggleRow, saving && styles.disabledButton]}
            onPress={() => setIsHomemade((previous) => !previous)}
            disabled={saving}
          >
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Homemade food</Text>
              <Text style={styles.toggleSubtitle}>
                Was this meal prepared at home?
              </Text>
            </View>

            <View style={[styles.toggle, isHomemade && styles.toggleActive]}>
              {isHomemade && (
                <Ionicons name="checkmark" size={15} color={Colors.black} />
              )}
            </View>
          </Pressable>

          <Pressable
            style={[styles.primaryButton, saving && styles.disabledButton]}
            onPress={handleSaveEntry}
            disabled={saving || photoBusy}
          >
            {saving ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={19}
                  color={Colors.black}
                />
                <Text style={styles.primaryButtonText}>
                  {editingEntry ? 'SAVE CHANGES' : 'SAVE FOOD ENTRY'}
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            style={styles.cancelButton}
            onPress={resetForm}
            disabled={saving}
          >
            <Text style={styles.cancelText}>CANCEL</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.entriesSection}>
        <Text style={styles.sectionTitle}>MEALS AND FOOD ENTRIES</Text>

        {entries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="restaurant-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No food entries yet</Text>
            <Text style={styles.stateText}>
              Add your first meal to start completing this day.
            </Text>
          </View>
        ) : (
          entries.map((entry) => (
            <View key={entry.id} style={styles.entryCard}>
              <View style={styles.entryTop}>
                <View style={styles.mealTypeBadge}>
                  <Text style={styles.mealTypeText}>
                    {mealLabels[entry.meal_type] || 'Other'}
                  </Text>
                </View>

                {!!entry.meal_time && (
                  <Text style={styles.entryTime}>{entry.meal_time.slice(0, 5)}</Text>
                )}
              </View>

              <Text style={styles.entryName}>{entry.food_name}</Text>
              <Text style={styles.entryQuantity}>
                {entry.quantity} {entry.unit}
                {entry.is_homemade ? ' · Homemade' : ''}
              </Text>

              {!!entry.preparation && (
                <Text style={styles.entryDescription}>{entry.preparation}</Text>
              )}

              {!!entry.notes && (
                <Text style={styles.entryNotes}>{entry.notes}</Text>
              )}

              {!!entry.photoUrl && (
                <Image
                  source={{ uri: entry.photoUrl }}
                  style={styles.entryPhoto}
                  resizeMode="cover"
                />
              )}

              {!!entry.photo_path && !entry.photoUrl && (
                <Text style={styles.photoUnavailable}>
                  Photo preview unavailable. Reopen the diary to refresh it.
                </Text>
              )}

              {isDraft && (
                <View style={styles.entryActions}>
                  <Pressable
                    style={styles.actionButton}
                    onPress={() => startEditing(entry)}
                  >
                    <Ionicons name="create-outline" size={17} color={Colors.primary} />
                    <Text style={styles.editText}>EDIT</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionButton}
                    disabled={deletingId === entry.id}
                    onPress={() => handleDeleteEntry(entry)}
                  >
                    {deletingId === entry.id ? (
                      <ActivityIndicator color={Colors.danger || '#FF5555'} />
                    ) : (
                      <>
                        <Ionicons
                          name="trash-outline"
                          size={17}
                          color={Colors.danger || '#FF5555'}
                        />
                        <Text style={styles.deleteText}>DELETE</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              )}
            </View>
          ))
        )}
      </View>

      <OptionModal
        visible={showMealPicker}
        title="Select meal type"
        options={mealTypes}
        selected={mealType}
        onSelect={setMealType}
        onClose={() => setShowMealPicker(false)}
      />

      <OptionModal
        visible={showUnitPicker}
        title="Select quantity unit"
        options={units}
        selected={unit}
        onSelect={setUnit}
        onClose={() => setShowUnitPicker(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  overviewCard: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  overviewIcon: {
    alignItems: 'center',
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  overviewCopy: {
    flex: 1,
    gap: 4,
  },
  overviewTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '900',
  },
  overviewSubtitle: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  statusBadge: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  statusBadgeSubmitted: {
    backgroundColor: Colors.surface,
  },
  statusText: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
  },
  readOnlyNotice: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  noticeText: {
    color: Colors.textMuted,
    flex: 1,
    fontSize: 11,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    minHeight: 50,
    padding: Spacing.md,
  },
  primaryButtonText: {
    color: Colors.black,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  disabledButton: {
    opacity: 0.6,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  formHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  formTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  fieldLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.9,
    marginTop: Spacing.xs,
  },
  selector: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: Spacing.md,
  },
  selectorText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    color: Colors.text,
    fontSize: 13,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  quantityRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quantityInput: {
    flex: 1,
  },
  unitSelector: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'space-between',
    minWidth: 90,
    paddingHorizontal: Spacing.md,
  },
  multilineInput: {
    minHeight: 76,
    paddingTop: Spacing.md,
  },
  photoPreview: {
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photoPreviewImage: {
    height: 190,
    width: '100%',
  },
  photoPlaceholder: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderStyle: 'dashed',
    borderWidth: 1,
    gap: Spacing.sm,
    padding: Spacing.xl,
  },
  photoPlaceholderText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  photoHintText: {
    color: Colors.textMuted,
    fontSize: 9,
  },
  photoButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  photoButton: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    justifyContent: 'center',
    minHeight: 46,
  },
  photoButtonText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
  },
  removePhotoButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.xs,
    justifyContent: 'center',
    padding: Spacing.sm,
  },
  removePhotoText: {
    color: Colors.danger || '#FF5555',
    fontSize: 10,
    fontWeight: '900',
  },
  toggleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  toggleCopy: {
    flex: 1,
    gap: 4,
  },
  toggleTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  toggleSubtitle: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  toggle: {
    alignItems: 'center',
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    height: 26,
    justifyContent: 'center',
    width: 26,
  },
  toggleActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  cancelButton: {
    alignItems: 'center',
    padding: Spacing.sm,
  },
  cancelText: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  entriesSection: {
    gap: Spacing.md,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
    padding: Spacing.xl,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  entryCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  entryTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  mealTypeBadge: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  mealTypeText: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '900',
  },
  entryTime: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  entryName: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '900',
  },
  entryQuantity: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  entryDescription: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  entryNotes: {
    color: Colors.textMuted,
    fontSize: 11,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  entryPhoto: {
    borderRadius: Radius.md,
    height: 180,
    marginTop: Spacing.xs,
    width: '100%',
  },
  photoUnavailable: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  entryActions: {
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: Spacing.xl,
    marginTop: Spacing.xs,
    paddingTop: Spacing.md,
  },
  actionButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  editText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
  },
  deleteText: {
    color: Colors.danger || '#FF5555',
    fontSize: 10,
    fontWeight: '900',
  },
  stateContainer: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  stateCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  stateText: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  errorCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  errorText: {
    color: Colors.danger || '#FF5555',
    flex: 1,
    fontSize: 12,
    textAlign: 'center',
  },
  modalBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    borderWidth: 1,
    maxHeight: '80%',
    padding: Spacing.lg,
  },
  modalTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: Spacing.md,
  },
  modalOption: {
    alignItems: 'center',
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: Spacing.sm,
  },
  modalOptionSelected: {
    backgroundColor: Colors.accent,
  },
  modalOptionText: {
    color: Colors.text,
    fontSize: 13,
  },
  modalOptionTextSelected: {
    color: Colors.primary,
    fontWeight: '800',
  },
});