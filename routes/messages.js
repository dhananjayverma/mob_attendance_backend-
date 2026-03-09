const express = require('express');
const mongoose = require('mongoose');
const { authMiddleware } = require('../middleware/auth');
const Conversation = require('../models/Conversation');
const ChatMessage = require('../models/ChatMessage');

const router = express.Router();

function formatTime(d) {
  const date = new Date(d);
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

router.get('/conversations', authMiddleware, async (req, res) => {
  try {
    let conversations = await Conversation.find({ userId: req.user.mongoId })
      .sort({ updatedAt: -1 })
      .lean();

    if (conversations.length === 0) {
      const created = await Conversation.create({
        userId: req.user.mongoId,
        name: 'Support',
        avatar: 'S',
      });

      await ChatMessage.create({
        conversationId: created._id,
        userId: req.user.mongoId,
        text: 'Hi! This is support. Reach out here if you need help.',
        fromMe: false,
        read: false,
      });

      conversations = await Conversation.find({ userId: req.user.mongoId })
        .sort({ updatedAt: -1 })
        .lean();
    }

    const ids = conversations.map((c) => c._id);
    const [lastMessages, unreadCounts] = await Promise.all([
      ChatMessage.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(req.user.mongoId), conversationId: { $in: ids } } },
        { $sort: { createdAt: -1 } },
        { $group: { _id: '$conversationId', text: { $first: '$text' }, createdAt: { $first: '$createdAt' } } },
      ]),
      ChatMessage.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user.mongoId),
            conversationId: { $in: ids },
            fromMe: false,
            read: false,
          },
        },
        { $group: { _id: '$conversationId', unread: { $sum: 1 } } },
      ]),
    ]);

    const lastMap = new Map(lastMessages.map((m) => [m._id.toString(), m]));
    const unreadMap = new Map(unreadCounts.map((u) => [u._id.toString(), u.unread]));

    res.json({
      success: true,
      conversations: conversations.map((c) => {
        const last = lastMap.get(c._id.toString());
        return {
          id: c._id.toString(),
          name: c.name,
          avatar: c.avatar || c.name.charAt(0).toUpperCase(),
          lastMessage: last ? last.text : '',
          time: last ? formatTime(last.createdAt) : '',
          unread: unreadMap.get(c._id.toString()) || 0,
        };
      }),
    });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/conversations/:id/messages', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation id' });
    }

    const conversation = await Conversation.findOne({ _id: id, userId: req.user.mongoId }).lean();
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const messages = await ChatMessage.find({ conversationId: id, userId: req.user.mongoId })
      .sort({ createdAt: 1 })
      .lean();

    await ChatMessage.updateMany(
      { conversationId: id, userId: req.user.mongoId, fromMe: false, read: false },
      { $set: { read: true } }
    );

    res.json({
      success: true,
      conversation: {
        id: conversation._id.toString(),
        name: conversation.name,
        avatar: conversation.avatar || conversation.name.charAt(0).toUpperCase(),
      },
      messages: messages.map((m) => ({
        id: m._id.toString(),
        text: m.text,
        fromMe: m.fromMe,
        time: formatTime(m.createdAt),
        createdAt: m.createdAt,
      })),
    });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.post('/conversations/:id/messages', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid conversation id' });
    }
    if (!text || !String(text).trim()) {
      return res.status(400).json({ success: false, message: 'Message text is required' });
    }

    const conversation = await Conversation.findOne({ _id: id, userId: req.user.mongoId });
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const message = await ChatMessage.create({
      conversationId: conversation._id,
      userId: req.user.mongoId,
      text: String(text).trim(),
      fromMe: true,
      read: true,
    });

    conversation.updatedAt = new Date();
    await conversation.save();

    res.status(201).json({
      success: true,
      message: {
        id: message._id.toString(),
        text: message.text,
        fromMe: message.fromMe,
        time: formatTime(message.createdAt),
        createdAt: message.createdAt,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
