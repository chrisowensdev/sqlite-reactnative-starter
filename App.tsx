import React, { useEffect, useState } from "react";
import {
	View,
	Text,
	TextInput,
	Button,
	FlatList,
	TouchableOpacity,
	StyleSheet,
	Alert,
} from "react-native";
import * as SQLite from "expo-sqlite";

type Note = {
	id: number;
	title: string;
	body: string | null;
	created_at: number;
};

// New API (SDK 52+): open the DB synchronously
const db = SQLite.openDatabaseSync("notes.db");

export default function App() {
	const [title, setTitle] = useState("");
	const [body, setBody] = useState("");
	const [notes, setNotes] = useState<Note[]>([]);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		(async () => {
			try {
				// Do one-time setup (pragma + table creation) in a single batch
				await db.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            body TEXT,
            created_at INTEGER NOT NULL
          );
        `);
				await refresh();
				setReady(true);
			} catch (e: any) {
				Alert.alert("DB init error", String(e?.message ?? e));
			}
		})();
	}, []);

	const refresh = async () => {
		try {
			// Fetch all rows as an array of objects
			const rows = await db.getAllAsync<Note>(
				"SELECT * FROM notes ORDER BY id DESC;"
			);
			setNotes(rows);
		} catch (e: any) {
			Alert.alert("Select error", String(e?.message ?? e));
		}
	};

	const addNote = async () => {
		const t = title.trim();
		const b = body.trim();
		if (!t) {
			Alert.alert("Missing title", "Please enter a title before saving.");
			return;
		}
		try {
			await db.runAsync(
				"INSERT INTO notes (title, body, created_at) VALUES (?, ?, ?);",
				t,
				b || null,
				Date.now()
			);
			setTitle("");
			setBody("");
			await refresh();
		} catch (e: any) {
			Alert.alert("Insert error", String(e?.message ?? e));
		}
	};

	const deleteNote = async (id: number) => {
		try {
			await db.runAsync("DELETE FROM notes WHERE id = ?;", id);
			await refresh();
		} catch (e: any) {
			Alert.alert("Delete error", String(e?.message ?? e));
		}
	};

	const clearAll = async () => {
		try {
			await db.runAsync("DELETE FROM notes;");
			await refresh();
		} catch (e: any) {
			Alert.alert("Clear error", String(e?.message ?? e));
		}
	};

	const Item = ({ item }: { item: Note }) => (
		<View style={styles.card}>
			<View style={{ flex: 1 }}>
				<Text style={styles.cardTitle}>{item.title}</Text>
				{!!item.body && (
					<Text style={styles.cardBody}>{item.body}</Text>
				)}
				<Text style={styles.cardMeta}>
					{new Date(item.created_at).toLocaleString()}
				</Text>
			</View>
			<TouchableOpacity
				onPress={() => deleteNote(item.id)}
				style={styles.delete}
			>
				<Text style={{ color: "#fff", fontWeight: "600" }}>Delete</Text>
			</TouchableOpacity>
		</View>
	);

	return (
		<View style={styles.container}>
			<Text style={styles.h1}>SQLite Notes (Expo SDK 52+)</Text>

			<TextInput
				style={styles.input}
				placeholder="Title"
				value={title}
				onChangeText={setTitle}
				editable={ready}
			/>
			<TextInput
				style={[styles.input, styles.multiline]}
				placeholder="Body (optional)"
				value={body}
				onChangeText={setBody}
				editable={ready}
				multiline
			/>

			<View style={styles.row}>
				<Button title="Save" onPress={addNote} disabled={!ready} />
				<View style={{ width: 12 }} />
				<Button
					title="Clear All"
					color="red"
					onPress={clearAll}
					disabled={!ready}
				/>
			</View>

			<FlatList
				data={notes}
				keyExtractor={(n) => String(n.id)}
				renderItem={Item}
				contentContainerStyle={{ paddingVertical: 8 }}
				ListEmptyComponent={
					<Text
						style={{
							textAlign: "center",
							opacity: 0.5,
							marginTop: 24,
						}}
					>
						{ready ? "No notes yet." : "Initializing database..."}
					</Text>
				}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: 16,
		paddingTop: 48,
		backgroundColor: "#f6f6f6",
	},
	h1: { fontSize: 22, fontWeight: "700", marginBottom: 12 },
	input: {
		backgroundColor: "#fff",
		borderRadius: 8,
		borderWidth: 1,
		borderColor: "#ddd",
		padding: 12,
		marginBottom: 10,
	},
	multiline: { minHeight: 80, textAlignVertical: "top" },
	row: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
	card: {
		flexDirection: "row",
		alignItems: "flex-start",
		backgroundColor: "#fff",
		borderRadius: 12,
		padding: 12,
		marginBottom: 10,
		borderColor: "#eee",
		borderWidth: 1,
		shadowColor: "#000",
		shadowOpacity: 0.05,
		shadowOffset: { width: 0, height: 1 },
		shadowRadius: 2,
		elevation: 1,
	},
	cardTitle: { fontSize: 16, fontWeight: "600", marginBottom: 4 },
	cardBody: { fontSize: 14, opacity: 0.85, marginBottom: 6 },
	cardMeta: { fontSize: 12, opacity: 0.5 },
	delete: {
		backgroundColor: "#ef4444",
		paddingHorizontal: 10,
		paddingVertical: 6,
		borderRadius: 8,
		alignSelf: "center",
		marginLeft: 12,
	},
});
