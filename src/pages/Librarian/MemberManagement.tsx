import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Search, Eye, UserCheck, UserX } from "lucide-react";
import Navbar from "@/components/Layout/Navbar";

const MemberManagement = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [members, setMembers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  useEffect(() => {
    checkAuth();
    fetchMembers();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "librarian" && profile?.role !== "admin") {
      navigate("/dashboard");
    }
  };

  const fetchMembers = async () => {
    const { data, error } = await supabase
      .from("members")
      .select(`
        *,
        profiles:user_id(full_name, phone),
        branches(name),
        loans(count),
        fines(count)
      `)
      .order("member_since", { ascending: false });

    if (error) {
      toast({ title: "Error fetching members", variant: "destructive" });
    } else {
      setMembers(data || []);
    }
  };

  const handleStatusToggle = async (memberId: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "suspended" : "active";
    
    const { error } = await supabase
      .from("members")
      .update({ status: newStatus })
      .eq("id", memberId);

    if (error) {
      toast({ title: "Error updating member status", variant: "destructive" });
    } else {
      toast({ title: `Member ${newStatus === "active" ? "activated" : "suspended"}` });
      fetchMembers();
    }
  };

  const viewDetails = async (member: any) => {
    const { data: loans } = await supabase
      .from("loans")
      .select("*, copies(*, books(title))")
      .eq("member_id", member.id)
      .order("issued_at", { ascending: false })
      .limit(10);

    const { data: fines } = await supabase
      .from("fines")
      .select("*")
      .eq("member_id", member.id)
      .order("created_at", { ascending: false });

    setSelectedMember({ ...member, recentLoans: loans || [], fines: fines || [] });
    setIsDetailsOpen(true);
  };

  const filteredMembers = members.filter(member =>
    member.membership_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.address?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Member Management</h1>
          <p className="text-muted-foreground">Manage library members and their accounts</p>
        </div>

        <Card className="p-6">
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search by membership ID, name, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Membership ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Active Loans</TableHead>
                  <TableHead>Outstanding Fines</TableHead>
                  <TableHead>Member Since</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No members found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.membership_id}</TableCell>
                      <TableCell>{member.profiles?.full_name || "N/A"}</TableCell>
                      <TableCell>{member.branches?.name || "N/A"}</TableCell>
                      <TableCell>
                        <Badge variant={member.status === "active" ? "default" : "destructive"}>
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{member.loans?.[0]?.count || 0}</TableCell>
                      <TableCell>{member.fines?.[0]?.count || 0}</TableCell>
                      <TableCell>{new Date(member.member_since).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => viewDetails(member)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant={member.status === "active" ? "destructive" : "default"}
                            onClick={() => handleStatusToggle(member.id, member.status)}
                          >
                            {member.status === "active" ? (
                              <UserX className="h-4 w-4" />
                            ) : (
                              <UserCheck className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Member Details</DialogTitle>
            </DialogHeader>
            {selectedMember && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">{selectedMember.profiles?.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Membership ID</p>
                    <p className="font-medium">{selectedMember.membership_id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{selectedMember.profiles?.phone || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge variant={selectedMember.status === "active" ? "default" : "destructive"}>
                      {selectedMember.status}
                    </Badge>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="font-medium">{selectedMember.address || "N/A"}</p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">Recent Loans</h3>
                  {selectedMember.recentLoans?.length > 0 ? (
                    <div className="space-y-2">
                      {selectedMember.recentLoans.map((loan: any) => (
                        <Card key={loan.id} className="p-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium">{loan.copies?.books?.title}</p>
                              <p className="text-sm text-muted-foreground">
                                Issued: {new Date(loan.issued_at).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge>{loan.status}</Badge>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No loan history</p>
                  )}
                </div>

                <div>
                  <h3 className="font-semibold mb-3">Fines</h3>
                  {selectedMember.fines?.length > 0 ? (
                    <div className="space-y-2">
                      {selectedMember.fines.map((fine: any) => (
                        <Card key={fine.id} className="p-3">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="font-medium">${fine.amount}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(fine.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge variant={fine.paid ? "default" : "destructive"}>
                              {fine.paid ? "Paid" : "Unpaid"}
                            </Badge>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No fines</p>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default MemberManagement;