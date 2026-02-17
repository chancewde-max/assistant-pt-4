import { useState, useCallback } from "react";
import { sendMessage, uploadPDF } from "../services/claude";

export function useChat(password) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadedDocs, setUploadedDocs] = useState([]);

  const send = useCallback(
    async (text, file) => {
      setIsLoading(true);
      setError(null);

      try {
        let userContent = text;
        let displayContent = text;

        // Handle PDF upload
        if (file) {
          const uploadResult = await uploadPDF(file, password);

          if (uploadResult.warning) {
            setError(uploadResult.warning);
            setIsLoading(false);
            return;
          }

          const docInfo = {
            filename: uploadResult.filename,
            pages: uploadResult.pages,
            characters: uploadResult.characters,
          };
          setUploadedDocs((prev) => [...prev, docInfo]);

          // Inject PDF text into the message so Claude can see it
          displayContent = text || `Uploaded: ${uploadResult.filename}`;
          userContent = `[The user uploaded a PDF document: "${uploadResult.filename}" (${uploadResult.pages} pages). Here is the extracted text content:]\n\n---\n${uploadResult.text}\n---\n\n${text || "I just uploaded this document. What can you tell me about it?"}`;
        }

        const userMessage = {
          role: "user",
          content: userContent,
          displayContent,
          timestamp: Date.now(),
          file: file ? { name: file.name, size: file.size } : null,
        };
        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);

        // Send to API — use actual content (with PDF text) for API, display content for UI
        const apiMessages = updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const result = await sendMessage(apiMessages, password);

        const assistantMessage = {
          role: "assistant",
          content: result.text,
          displayContent: result.text,
          toolsUsed: result.toolsUsed,
          usage: result.usage,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    },
    [messages, password]
  );

  const clearChat = useCallback(() => {
    setMessages([]);
    setUploadedDocs([]);
    setError(null);
  }, []);

  return { messages, isLoading, error, uploadedDocs, send, clearChat };
}
