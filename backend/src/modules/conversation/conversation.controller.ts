import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, UseGuards } from "@nestjs/common";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { MemberGuard } from "../../common/guards/member.guard";
import type { JwtUser } from "../../common/types/jwt-user.type";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { ChatDto } from "./dto/chat.dto";
import { CreateConversationDto } from "./dto/create-conversation.dto";
import { ConversationService } from "./conversation.service";

@Controller("conversations")
@UseGuards(JwtAuthGuard)
export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  @Post()
  async createConversation(@CurrentUser() user: JwtUser, @Body() dto: CreateConversationDto) {
    return this.conversationService.createConversation(user.sub, dto);
  }

  @Get()
  async getConversations(@CurrentUser() user: JwtUser) {
    return this.conversationService.listConversations(user.sub);
  }

  @Get(":id/messages")
  async getMessages(@CurrentUser() user: JwtUser, @Param("id", ParseIntPipe) id: number) {
    return this.conversationService.getMessages(user.sub, id);
  }

  @Delete(":id")
  async deleteConversation(@CurrentUser() user: JwtUser, @Param("id", ParseIntPipe) id: number) {
    return this.conversationService.deleteConversation(user.sub, id);
  }

  @Post(":id/chat")
  @UseGuards(MemberGuard)
  async chat(
    @CurrentUser() user: JwtUser,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: ChatDto,
  ) {
    return this.conversationService.chat(user.sub, id, dto);
  }
}